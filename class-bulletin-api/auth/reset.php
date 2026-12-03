<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$data = read_json();

$token   = is_string($data['token'] ?? null) ? $data['token'] : '';
$new     = is_string($data['new_password'] ?? null) ? $data['new_password'] : '';
$confirm = is_string($data['confirm_password'] ?? null) ? $data['confirm_password'] : '';

$errors = [];
if (strlen($new) < 8 || !preg_match('/[A-Za-z]/', $new) || !preg_match('/\d/', $new)) {
    $errors['new_password'] = 'Use at least 8 characters with a letter and a number.';
}
if ($new !== $confirm) {
    $errors['confirm_password'] = 'Passwords do not match.';
}
if ($errors) {
    json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
}

$invalid = 'This reset link is not valid or has expired. Please ask for a new one.';
if (!preg_match('/^[a-f0-9]{64}$/', $token)) {
    json_response(400, ['error' => $invalid]);
}

$db   = get_db();
$hash = hash('sha256', $token);

$find = $db->prepare(
    'SELECT r.id, r.user_id, u.email
     FROM password_resets r
     JOIN users u ON u.id = r.user_id
     WHERE r.token_hash = :hash AND r.used_at IS NULL AND r.expires_at > NOW()'
);
$find->execute([':hash' => $hash]);
$reset = $find->fetch();

if (!$reset) {
    json_response(400, ['error' => $invalid]);
}

$db->beginTransaction();
$db->prepare('UPDATE users SET password = :password WHERE id = :id')
   ->execute([':password' => password_hash($new, PASSWORD_DEFAULT), ':id' => $reset['user_id']]);
// This link and any other open links stop working.
$db->prepare('UPDATE password_resets SET used_at = NOW() WHERE user_id = :id AND used_at IS NULL')
   ->execute([':id' => $reset['user_id']]);
// A locked-out person can log in again with the new password.
$db->prepare('DELETE FROM login_attempts WHERE email = :email')->execute([':email' => $reset['email']]);
$db->commit();

json_response(200, ['message' => 'Your password was changed. You can log in now.']);