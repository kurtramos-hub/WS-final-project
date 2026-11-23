<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../avatar_helpers.php';

require_method('GET');
start_secure_session();

if (empty($_SESSION['user_id'])) {
    json_response(401, ['error' => 'Not logged in.']);
}

$stmt = get_db()->prepare('SELECT id, name, email, role, avatar FROM users WHERE id = :id');
$stmt->execute([':id' => $_SESSION['user_id']]);
$row = $stmt->fetch();

if (!$row) {
    json_response(401, ['error' => 'Not logged in.']);
}

json_response(200, [
    'user' => [
        'id'         => (int) $row['id'],
        'name'       => $row['name'],
        'email'      => $row['email'],
        'role'       => $row['role'],
        'avatar_url' => avatar_url($row['avatar']),
    ],
]);
