<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../mail_helpers.php';

const RESET_MINUTES        = 30; // how long a link works
const MAX_LINKS_PER_USER   = 3;  // per hour, for one account
const MAX_LINKS_PER_IP     = 10; // per hour, from one computer

require_method('POST');
$data  = read_json();
$email = is_string($data['email'] ?? null) ? strtolower(trim($data['email'])) : '';

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    $msg = 'Enter a valid email address.';
    json_response(422, ['error' => $msg, 'fields' => ['email' => $msg]]);
}

$db = get_db();
$ip = substr($_SERVER['REMOTE_ADDR'] ?? 'unknown', 0, 45);

$byIp = $db->prepare("SELECT COUNT(*) FROM password_resets WHERE ip = :ip AND created_at > NOW() - INTERVAL '1 hour'");
$byIp->execute([':ip' => $ip]);
if ((int) $byIp->fetchColumn() >= MAX_LINKS_PER_IP) {
    json_response(429, ['error' => 'Too many requests. Please try again later.']);
}

$find = $db->prepare('SELECT id FROM users WHERE email = :email');
$find->execute([':email' => $email]);
$userId = $find->fetchColumn();

if ($userId !== false) {
    $recent = $db->prepare("SELECT COUNT(*) FROM password_resets WHERE user_id = :id AND created_at > NOW() - INTERVAL '1 hour'");
    $recent->execute([':id' => $userId]);

    if ((int) $recent->fetchColumn() < MAX_LINKS_PER_USER) {
        $token = bin2hex(random_bytes(32)); // the secret in the link

        $db->beginTransaction();
        // Older links stop working.
        $db->prepare('UPDATE password_resets SET used_at = NOW() WHERE user_id = :id AND used_at IS NULL')
           ->execute([':id' => $userId]);
        // Only a hash of the token is saved.
        $db->prepare(
            sprintf("INSERT INTO password_resets (user_id, token_hash, expires_at, ip)
                     VALUES (:id, :hash, NOW() + INTERVAL '%d minutes', :ip)", RESET_MINUTES)
        )->execute([':id' => $userId, ':hash' => hash('sha256', $token), ':ip' => $ip]);
        $db->commit();

        send_reset_link($email, $token);
    }
}

// The same answer whether or not the email exists, so nobody can find out who has an account.
json_response(200, ['message' => 'If that email is registered, a reset link has been sent.']);