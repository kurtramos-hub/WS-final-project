<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$user = require_login();

$data    = read_json();
$postId  = read_post_id($data);
$content = clean_comment_input($data);

$parentId = null;
if (isset($data['parent_id'])) {
    $parentId = read_parent_id($data);
}

// Everyone can write a comment, but only admins can reply to one.
if ($user['role'] !== 'admin' && $parentId !== null) {
    json_response(403, ['error' => 'Only admins can reply to comments.']);
}

$db = get_db();

$check = $db->prepare('SELECT 1 FROM announcements WHERE id = :id');
$check->execute([':id' => $postId]);
if (!$check->fetchColumn()) {
    json_response(404, ['error' => 'Announcement not found.']);
}

if ($parentId !== null) {
    $p = $db->prepare('SELECT announcement_id, parent_id FROM comments WHERE id = :id');
    $p->execute([':id' => $parentId]);
    $parent = $p->fetch();
    if (!$parent) {
        json_response(404, ['error' => 'Comment not found.']);
    }
    if ((int) $parent['announcement_id'] !== $postId) {
        json_response(422, ['error' => 'That comment belongs to a different announcement.']);
    }
    if ($parent['parent_id'] !== null) {
        json_response(422, ['error' => 'You can only reply to a main comment.']);
    }
}

$stmt = $db->prepare(
    'INSERT INTO comments (announcement_id, user_id, comment, parent_id)
     VALUES (:post_id, :user_id, :comment, :parent_id)
     RETURNING id'
);
$stmt->execute([
    ':post_id'   => $postId,
    ':user_id'   => $user['id'],
    ':comment'   => $content,
    ':parent_id' => $parentId,
]);
$id = (int) $stmt->fetchColumn();

json_response(201, ['comment' => find_comment($id, $user['id'])]);