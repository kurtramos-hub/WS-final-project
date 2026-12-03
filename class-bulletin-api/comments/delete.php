<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('DELETE');
$user = require_login();

$id = read_comment_id(read_json());

$db = get_db();

// Who wrote the comment, and who posted the announcement it is on?
$find = $db->prepare(
    'SELECT c.user_id, a.author_id AS post_author
     FROM comments c
     JOIN announcements a ON a.id = c.announcement_id
     WHERE c.id = :id'
);
$find->execute([':id' => $id]);
$row = $find->fetch();

if (!$row) {
    json_response(404, ['error' => 'Comment not found.']);
}

// Allowed: the person who wrote it, or the admin who posted the announcement.
$isWriter    = (int) $row['user_id'] === $user['id'];
$isPostOwner = (int) $row['post_author'] === $user['id'];
if (!$isWriter && !$isPostOwner) {
    json_response(403, ['error' => 'You can only delete your own comments, or comments on your own announcements.']);
}

$db->prepare('DELETE FROM comments WHERE id = :id')->execute([':id' => $id]);

json_response(200, ['message' => 'Comment deleted.']);