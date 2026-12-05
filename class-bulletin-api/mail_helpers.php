<?php
declare(strict_types=1);

// Delivers the reset link. The way is chosen in config/mail.php:
//   'smtp' = a real email through Gmail, 'mail' = PHP's mail(), 'log' = only the log file.
// If sending does not work, the link and the reason are written to logs/reset-links.log,
// so you can always see what happened.
function send_reset_link(string $email, string $token): void
{
    $file = __DIR__ . '/config/mail.php';
    $cfg  = is_file($file) ? require $file : [];
    $mode = (string) ($cfg['mode'] ?? 'log');
    $base = rtrim((string) ($cfg['app_url'] ?? 'http://localhost:3000'), '/');
    $link = $base . '/reset-password?token=' . $token;

    $subject = 'Reset your Class Bulletin password';
    $text    = "Hello,\r\n\r\n"
             . "We got a request to reset your Class Bulletin password. Open this link to choose a new one.\r\n"
             . "It works for 30 minutes and only one time:\r\n\r\n"
             . $link . "\r\n\r\n"
             . "If you did not ask for this, you can ignore this email. Your password will not change.\r\n";

    $safe = htmlspecialchars($link, ENT_QUOTES, 'UTF-8');
    $html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;color:#23282b;line-height:1.5">'
          . '<h2 style="margin:0 0 12px">Reset your password</h2>'
          . '<p>We got a request to reset your Class Bulletin password. Click the button to choose a new one. '
          . 'The link works for 30 minutes and only one time.</p>'
          . '<p style="margin:24px 0"><a href="' . $safe . '" style="background:#2f484e;color:#ffffff;padding:12px 20px;'
          . 'border-radius:6px;text-decoration:none;font-weight:bold;display:inline-block">Choose a new password</a></p>'
          . '<p style="font-size:13px;color:#5e6368">If the button does not work, copy this address into your browser:<br>' . $safe . '</p>'
          . '<p style="font-size:13px;color:#5e6368">If you did not ask for this, you can ignore this email. Your password will not change.</p>'
          . '</div>';

    $reason = '';
    try {
        if ($mode === 'smtp') {
            smtp_send($cfg, $email, $subject, $html, $text);
            return;
        }
        if ($mode === 'mail') {
            $from    = (string) ($cfg['from_email'] ?? 'no-reply@classbulletin.local');
            $headers = "From: $from\r\nContent-Type: text/plain; charset=UTF-8\r\n";
            if (@mail($email, $subject, $text, $headers)) {
                return;
            }
            $reason = 'mail() did not work';
        }
    } catch (Throwable $e) {
        $reason = $e->getMessage();
        error_log('Sending the reset email failed: ' . $reason);
    }

    // Log mode, or sending failed: write the link (and the reason) to the log file.
    $dir = __DIR__ . '/logs';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $note = $reason !== '' ? ' [email not sent: ' . preg_replace('/\s+/', ' ', $reason) . ']' : '';
    $line = sprintf("[%s] %s %s%s\n", date('Y-m-d H:i:s'), $email, $link, $note);
    file_put_contents($dir . '/reset-links.log', $line, FILE_APPEND | LOCK_EX);
}

// ---------------------------------------------------------------------------
// A small email sender for SMTP servers such as Gmail (no extra library needed).
// Port 465 with 'ssl', or port 587 with 'tls'. It throws an error if anything fails.
// ---------------------------------------------------------------------------
function smtp_send(array $cfg, string $to, string $subject, string $html, string $text): void
{
    $host      = (string) ($cfg['smtp_host'] ?? 'smtp.gmail.com');
    $port      = (int) ($cfg['smtp_port'] ?? 465);
    $secure    = (string) ($cfg['smtp_secure'] ?? 'ssl');
    $user      = (string) ($cfg['smtp_user'] ?? '');
    $pass      = str_replace(' ', '', (string) ($cfg['smtp_pass'] ?? '')); // Gmail shows the app password with spaces
    $fromEmail = (string) ($cfg['from_email'] ?? $user);
    $fromName  = (string) ($cfg['from_name'] ?? 'Class Bulletin');

    if ($user === '' || $pass === '' || strpos($user, 'PASTE-') !== false || strpos($pass, 'PASTE-') !== false) {
        throw new RuntimeException('The Gmail address or the app password is not filled in config/mail.php');
    }
    if (!filter_var($to, FILTER_VALIDATE_EMAIL) || !filter_var($fromEmail, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('One of the email addresses is not valid');
    }

    // Normally the certificate of the mail server is checked. See the README if your computer cannot do that.
    $verify  = ($cfg['smtp_verify_ssl'] ?? true) !== false;
    $context = stream_context_create(['ssl' => [
        'verify_peer'       => $verify,
        'verify_peer_name'  => $verify,
        'allow_self_signed' => !$verify,
        'peer_name'         => $host,
    ]]);

    $errno = 0;
    $errstr = '';
    $remote = ($secure === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;
    $fp = @stream_socket_client($remote, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $context);
    if (!$fp) {
        throw new RuntimeException("Could not connect to $host:$port ($errstr)");
    }
    stream_set_timeout($fp, 10);

    try {
        smtp_expect($fp, [220]);
        smtp_cmd($fp, 'EHLO classbulletin.local', [250]);

        if ($secure === 'tls') {
            smtp_cmd($fp, 'STARTTLS', [220]);
            if (!@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                throw new RuntimeException('Could not start the secure connection (STARTTLS)');
            }
            smtp_cmd($fp, 'EHLO classbulletin.local', [250]);
        }

        smtp_cmd($fp, 'AUTH LOGIN', [334]);
        smtp_cmd($fp, base64_encode($user), [334]);
        smtp_cmd($fp, base64_encode($pass), [235]); // 235 = logged in

        // The message: a plain text part and a nice HTML part.
        $boundary = '=_cb_' . bin2hex(random_bytes(8));
        $b64      = static fn (string $s): string => chunk_split(base64_encode($s), 76, "\r\n");
        $headers  = [
            'Date: ' . date('r'),
            'From: =?UTF-8?B?' . base64_encode($fromName) . '?= <' . $fromEmail . '>',
            'To: <' . $to . '>',
            'Subject: =?UTF-8?B?' . base64_encode($subject) . '?=',
            'Message-ID: <' . bin2hex(random_bytes(12)) . '@classbulletin.local>',
            'MIME-Version: 1.0',
            'Content-Type: multipart/alternative; boundary="' . $boundary . '"',
        ];
        $body = '--' . $boundary . "\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . $b64($text)
              . '--' . $boundary . "\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . $b64($html)
              . '--' . $boundary . "--\r\n";

        smtp_cmd($fp, 'MAIL FROM:<' . $fromEmail . '>', [250]);
        smtp_cmd($fp, 'RCPT TO:<' . $to . '>', [250, 251]);
        smtp_cmd($fp, 'DATA', [354]);
        fwrite($fp, implode("\r\n", $headers) . "\r\n\r\n" . $body . "\r\n.\r\n");
        smtp_expect($fp, [250]);

        try {
            smtp_cmd($fp, 'QUIT', [221]);
        } catch (Throwable $ignored) {
            // The email is already sent. A problem while saying goodbye does not matter.
        }
    } finally {
        fclose($fp);
    }
}

function smtp_cmd($fp, string $line, array $okCodes): string
{
    fwrite($fp, $line . "\r\n");
    return smtp_expect($fp, $okCodes);
}

// Reads the answer of the mail server and checks that it is one of the expected codes.
function smtp_expect($fp, array $okCodes): string
{
    $reply = '';
    while (($line = fgets($fp, 515)) !== false) {
        $reply .= $line;
        if (strlen($line) < 4 || $line[3] === ' ') { // the last line of an answer has a space after the code
            break;
        }
    }
    if ($reply === '') {
        throw new RuntimeException('The mail server did not answer (timeout)');
    }
    if (!in_array((int) substr($reply, 0, 3), $okCodes, true)) {
        throw new RuntimeException('The mail server said: ' . trim((string) preg_replace('/\s+/', ' ', $reply)));
    }
    return $reply;
}