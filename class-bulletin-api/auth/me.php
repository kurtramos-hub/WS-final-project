<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_method('GET');
start_secure_session();

if (empty($_SESSION['user_id'])) {
    json_response(401, ['error' => 'Not logged in.']);
}

json_response(200, [
    'user' => ['id' => $_SESSION['user_id'], 'name' => $_SESSION['name'], 'role' => $_SESSION['role']],
]);