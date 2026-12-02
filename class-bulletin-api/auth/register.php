<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$data = read_json();

// Sanitize
$name      = is_string($data['name'] ?? null) ? trim(strip_tags($data['name'])) : '';
$email     = is_string($data['email'] ?? null) ? strtolower(trim($data['email'])) : '';
$password  = is_string($data['password'] ?? null) ? $data['password'] : '';
$confirm   = is_string($data['confirmPassword'] ?? null) ? $data['confirmPassword'] : '';
$role      = is_string($data['role'] ?? null) ? $data['role'] : 'student';
$adminCode = is_string($data['adminCode'] ?? null) ? trim($data['adminCode']) : '';

// Validate
$errors = [];
if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
    $errors['name'] = 'Enter your full name (2 to 100 characters).';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    $errors['email'] = 'Enter a valid email address.';
}
if (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
    $errors['password'] = 'Use at least 8 characters with a letter and a number.';
}
if ($password !== $confirm) {
    $errors['confirmPassword'] = 'Passwords do not match.';
}
if (!in_array($role, ['student', 'admin'], true)) {
    $errors['role'] = 'Choose student or admin.';
}

// Only people who know the secret code can become an admin.
if ($role === 'admin' && !isset($errors['role'])) {
    $codeFile = __DIR__ . '/../config/admin_code.php';
    $expected = is_file($codeFile) ? require $codeFile : '';

    if (!is_string($expected) || $expected === '') {
        $errors['adminCode'] = 'Admin sign-up is turned off.';
    } elseif ($adminCode === '') {
        $errors['adminCode'] = 'Enter the admin code to register as an admin.';
    } elseif (!hash_equals($expected, $adminCode)) {
        $errors['adminCode'] = 'That admin code is not correct.';
    }
}

if ($errors) {
    json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
}

$pdo = get_db();

$check = $pdo->prepare('SELECT 1 FROM users WHERE email = :email');
$check->execute([':email' => $email]);
if ($check->fetch()) {
    json_response(409, ['error' => 'That email is already registered.', 'fields' => ['email' => 'That email is already registered.']]);
}

$insert = $pdo->prepare(
    'INSERT INTO users (name, email, password, role) VALUES (:name, :email, :password, :role) RETURNING id'
);
try {
    $insert->execute([
        ':name'     => $name,
        ':email'    => $email,
        ':password' => password_hash($password, PASSWORD_DEFAULT),
        ':role'     => $role,
    ]);
} catch (PDOException $e) {
    if ($e->getCode() === '23505') { // unique violation (race condition)
        json_response(409, ['error' => 'That email is already registered.', 'fields' => ['email' => 'That email is already registered.']]);
    }
    throw $e;
}
$userId = (int) $insert->fetchColumn();

// Log the new user in right away
start_secure_session();
session_regenerate_id(true);
$_SESSION['user_id'] = $userId;
$_SESSION['name']    = $name;
$_SESSION['role']    = $role;

json_response(201, [
    'message' => 'Account created.',
    'user'    => ['id' => $userId, 'name' => $name, 'email' => $email, 'role' => $role],
]);