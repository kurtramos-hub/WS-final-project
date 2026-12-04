<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../avatar_helpers.php';

require_method('GET');

// Checks the session (logged in, not idle, not too old) without asking the database.
$id = session_alive();
if ($id === null) {
    json_response(401, ['error' => 'Not logged in.']);
}

// One query gives the database check and everything this page needs.
$stmt = get_db()->prepare('SELECT id, name, email, role, avatar FROM users WHERE id = :id');
$stmt->execute([':id' => $id]);
$row = $stmt->fetch();

if (!$row) {
    end_session(); // the account no longer exists
    json_response(401, ['error' => 'Not logged in.']);
}

$_SESSION['name']       = $row['name'];
$_SESSION['role']       = $row['role'];
$_SESSION['checked_at'] = time();

json_response(200, [
    'user' => [
        'id'         => (int) $row['id'],
        'name'       => $row['name'],
        'email'      => $row['email'],
        'role'       => $row['role'],
        'avatar_url' => avatar_url($row['avatar']),
    ],
]);