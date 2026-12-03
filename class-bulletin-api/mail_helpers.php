<?php
declare(strict_types=1);

// Delivers the reset link: by email (mode "mail") or into logs/reset-links.log (mode "log").
function send_reset_link(string $email, string $token): void
{
    $file = __DIR__ . '/config/mail.php';
    $cfg  = is_file($file) ? require $file : [];
    $mode = $cfg['mode'] ?? 'log';
    $base = rtrim((string) ($cfg['app_url'] ?? 'http://localhost:3000'), '/');
    $link = $base . '/reset-password?token=' . $token;

    if ($mode === 'mail') {
        $from    = (string) ($cfg['from'] ?? 'no-reply@classbulletin.local');
        $subject = 'Reset your Class Bulletin password';
        $body    = "Hello,\r\n\r\n"
                 . "Use this link to choose a new password. It works for 30 minutes and only one time:\r\n"
                 . $link . "\r\n\r\n"
                 . "If you did not ask for this, you can ignore this email.\r\n";
        $headers = "From: $from\r\nContent-Type: text/plain; charset=UTF-8\r\n";

        if (@mail($email, $subject, $body, $headers)) {
            return;
        }
        error_log('mail() did not work, so the reset link was written to the log file instead.');
    }

    // Log mode (or mail failed)
    $dir = __DIR__ . '/logs';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $line = sprintf("[%s] %s %s\n", date('Y-m-d H:i:s'), $email, $link);
    file_put_contents($dir . '/reset-links.log', $line, FILE_APPEND | LOCK_EX);
}