<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('GET');
require_login();
$id = read_id();

$stmt = get_db()->prepare(
    'SELECT a.id, a.title, a.content, a.category, a.created_at, a.updated_at, u.name AS author
     FROM announcements a
     JOIN users u ON u.id = a.author_id
     WHERE a.id = :id'
);
$stmt->execute([':id' => $id]);
$post = $stmt->fetch();

if (!$post) {
    json_response(404, ['error' => 'Announcement not found.']);
}
$post['id'] = (int) $post['id'];

json_response(200, ['post' => $post]);