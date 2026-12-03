<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('GET');
$user = require_login();

$postId = read_post_id($_GET);

$stmt = get_db()->prepare(
    'SELECT c.id, c.parent_id, c.user_id, c.comment AS content, c.created_at,
            u.name AS author, u.role, u.avatar, a.author_id AS post_author
     FROM comments c
     JOIN users u ON u.id = c.user_id
     JOIN announcements a ON a.id = c.announcement_id
     WHERE c.announcement_id = :post_id
     ORDER BY c.created_at ASC, c.id ASC'
);
$stmt->execute([':post_id' => $postId]);

$comments = array_map(
    fn (array $row) => format_comment($row, $user['id']),
    $stmt->fetchAll()
);

json_response(200, ['comments' => $comments]);