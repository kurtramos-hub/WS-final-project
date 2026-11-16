<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$data = read_json();

$name     = is_string($data['name'] ?? null) ? trim(strip_tags($data['name'])) : '';
$email    = is_string($data['email'] ?? null) ? strtolower(trim($data['email'])) : '';
$password = is_string($data['password'] ?? null) ? $data['password'] : '';
$confirm  = is_string($data['confirmPassword'] ?? null) ? $data['confirmPassword'] : '';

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
if ($errors) {
    json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
}

$pdo = get_db();

$check = $pdo->prepare('SELECT 1 FROM users WHERE email = :email');
$check->execute([':email' => $email]);
if ($check->fetch()) {
    json_response(409, ['error' => 'That email is already registered.', 'fields' => ['email' => 'That email is already registered.']]);
}

// Role is ALWAYS 'student' here. Never accept a role from the client.
$insert = $pdo->prepare(
    "INSERT INTO users (name, email, password, role) VALUES (:name, :email, :password, 'student')"
);
try {
    $insert->execute([
        ':name'     => $name,
        ':email'    => $email,
        ':password' => password_hash($password, PASSWORD_DEFAULT),
    ]);
} catch (PDOException $e) {
    if ($e->getCode() === '23505') {
        json_response(409, ['error' => 'That email is already registered.', 'fields' => ['email' => 'That email is already registered.']]);
    }
    throw $e;
}

json_response(201, ['message' => 'Account created. You can log in now.']);