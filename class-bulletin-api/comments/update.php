<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('PUT');
$user = require_login();

$data    = read_json();
$id      = read_comment_id($data);
$content = clean_comment_input($data);

// The user_id check makes sure students can only edit their own comments.
$stmt = get_db()->prepare('UPDATE comments SET comment = :comment WHERE id = :id AND user_id = :user_id');
$stmt->execute([
    ':comment' => $content,
    ':id'      => $id,
    ':user_id' => $user['id'],
]);

if ($stmt->rowCount() === 0) {
    json_response(404, ['error' => 'Comment not found.']);
}

json_response(200, ['comment' => find_comment($id, $user['id'])]);
