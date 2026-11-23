<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('PUT');
$session = require_login();
$data    = read_json();

$current = is_string($data['current_password'] ?? null) ? $data['current_password'] : '';
$new     = is_string($data['new_password'] ?? null) ? $data['new_password'] : '';
$confirm = is_string($data['confirm_password'] ?? null) ? $data['confirm_password'] : '';

$errors = [];
if ($current === '') {
    $errors['current_password'] = 'Enter your current password.';
}
if (strlen($new) < 8 || !preg_match('/[A-Za-z]/', $new) || !preg_match('/\d/', $new)) {
    $errors['new_password'] = 'Use at least 8 characters with a letter and a number.';
}
if ($new !== $confirm) {
    $errors['confirm_password'] = 'Passwords do not match.';
}
if ($errors) {
    json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
}

$db = get_db();

$stmt = $db->prepare('SELECT password FROM users WHERE id = :id');
$stmt->execute([':id' => $session['id']]);
$hash = $stmt->fetchColumn();
if ($hash === false) {
    json_response(401, ['error' => 'Please log in first.']);
}

if (!password_verify($current, $hash)) {
    $msg = 'Current password is incorrect.';
    json_response(422, ['error' => $msg, 'fields' => ['current_password' => $msg]]);
}
if (password_verify($new, $hash)) {
    $msg = 'Choose a password you have not used just now.';
    json_response(422, ['error' => $msg, 'fields' => ['new_password' => $msg]]);
}

$upd = $db->prepare('UPDATE users SET password = :password WHERE id = :id');
$upd->execute([':password' => password_hash($new, PASSWORD_DEFAULT), ':id' => $session['id']]);

// New session id after a password change.
session_regenerate_id(true);

json_response(200, ['message' => 'Password changed.']);