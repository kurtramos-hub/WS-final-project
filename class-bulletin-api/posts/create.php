<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('POST');
$admin = require_admin();
$clean = clean_post_input(read_json());

$stmt = get_db()->prepare(
    'INSERT INTO announcements (title, content, category, author_id)
     VALUES (:title, :content, :category, :author) RETURNING id'
);
$stmt->execute([
    ':title'    => $clean['title'],
    ':content'  => $clean['content'],
    ':category' => $clean['category'],
    ':author'   => $admin['id'],
]);

json_response(201, ['id' => (int) $stmt->fetchColumn(), 'message' => 'Announcement posted.']);