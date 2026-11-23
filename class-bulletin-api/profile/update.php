<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../avatar_helpers.php';

require_method('PUT');
$session = require_login();
$data    = read_json();

$name    = is_string($data['name'] ?? null) ? trim(strip_tags($data['name'])) : '';
$email   = is_string($data['email'] ?? null) ? strtolower(trim($data['email'])) : '';
$current = is_string($data['current_password'] ?? null) ? $data['current_password'] : '';

$errors = [];
if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
    $errors['name'] = 'Enter your full name (2 to 100 characters).';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    $errors['email'] = 'Enter a valid email address.';
}
if ($errors) {
    json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
}

$db = get_db();

$stmt = $db->prepare('SELECT email, password, role, avatar FROM users WHERE id = :id');
$stmt->execute([':id' => $session['id']]);
$me = $stmt->fetch();
if (!$me) {
    json_response(401, ['error' => 'Please log in first.']);
}

// Changing the email needs the current password.
if ($email !== strtolower($me['email'])) {
    if ($current === '') {
        $msg = 'Enter your current password to change your email.';
        json_response(422, ['error' => $msg, 'fields' => ['current_password' => $msg]]);
    }
    if (!password_verify($current, $me['password'])) {
        $msg = 'Current password is incorrect.';
        json_response(422, ['error' => $msg, 'fields' => ['current_password' => $msg]]);
    }

    $taken = $db->prepare('SELECT 1 FROM users WHERE email = :email AND id <> :id');
    $taken->execute([':email' => $email, ':id' => $session['id']]);
    if ($taken->fetch()) {
        $msg = 'That email is already registered.';
        json_response(409, ['error' => $msg, 'fields' => ['email' => $msg]]);
    }
}

try {
    $upd = $db->prepare('UPDATE users SET name = :name, email = :email WHERE id = :id');
    $upd->execute([':name' => $name, ':email' => $email, ':id' => $session['id']]);
} catch (PDOException $e) {
    if ($e->getCode() === '23505') { // unique violation (race condition)
        $msg = 'That email is already registered.';
        json_response(409, ['error' => $msg, 'fields' => ['email' => $msg]]);
    }
    throw $e;
}

// The session keeps the name, so update it too.
$_SESSION['name'] = $name;

json_response(200, [
    'message' => 'Profile updated.',
    'user'    => [
        'id'         => $session['id'],
        'name'       => $name,
        'email'      => $email,
        'role'       => $me['role'],
        'avatar_url' => avatar_url($me['avatar']),
    ],
]);