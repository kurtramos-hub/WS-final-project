<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$user = require_login();
$data = read_json();

$db = get_db();

if (!empty($data['all'])) {
    $stmt = $db->prepare('UPDATE notifications SET is_read = true WHERE user_id = :user_id AND is_read = false');
    $stmt->execute([':user_id' => $user['id']]);
} else {
    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false || $id === null) {
        json_response(400, ['error' => 'Invalid notification id.']);
    }
    // The user_id check makes sure you can only mark your own notifications.
    $stmt = $db->prepare('UPDATE notifications SET is_read = true WHERE id = :id AND user_id = :user_id');
    $stmt->execute([':id' => $id, ':user_id' => $user['id']]);
}

json_response(200, ['message' => 'Marked as read.']);