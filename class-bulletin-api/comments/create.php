<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$user = require_login();

$data    = read_json();
$postId  = read_post_id($data);
$content = clean_comment_input($data);

$db = get_db();

$check = $db->prepare('SELECT 1 FROM announcements WHERE id = :id');
$check->execute([':id' => $postId]);
if (!$check->fetchColumn()) {
    json_response(404, ['error' => 'Announcement not found.']);
}

$stmt = $db->prepare(
    'INSERT INTO comments (announcement_id, user_id, comment)
     VALUES (:post_id, :user_id, :comment)
     RETURNING id'
);
$stmt->execute([
    ':post_id' => $postId,
    ':user_id' => $user['id'],
    ':comment' => $content,
]);
$id = (int) $stmt->fetchColumn();

json_response(201, ['comment' => find_comment($id, $user['id'])]);
