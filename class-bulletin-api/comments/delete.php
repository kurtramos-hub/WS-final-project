<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('DELETE');
$user = require_login();

$id = read_comment_id(read_json());

// The user_id check makes sure students can only delete their own comments.
$stmt = get_db()->prepare('DELETE FROM comments WHERE id = :id AND user_id = :user_id');
$stmt->execute([':id' => $id, ':user_id' => $user['id']]);

if ($stmt->rowCount() === 0) {
    json_response(404, ['error' => 'Comment not found.']);
}

json_response(200, ['message' => 'Comment deleted.']);
