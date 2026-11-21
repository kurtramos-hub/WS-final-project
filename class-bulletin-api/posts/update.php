<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('PUT');
$user  = require_admin();
$data  = read_json();
$id    = read_id($data);
$clean = clean_post_input($data);

$db = get_db();

$find = $db->prepare('SELECT author_id FROM announcements WHERE id = :id');
$find->execute([':id' => $id]);
$authorId = $find->fetchColumn();

if ($authorId === false) {
    json_response(404, ['error' => 'Announcement not found.']);
}
// Only the admin who posted it can edit it.
if ((int) $authorId !== $user['id']) {
    json_response(403, ['error' => 'You can only edit your own announcements.']);
}

$stmt = $db->prepare(
    'UPDATE announcements
     SET title = :title, content = :content, category = :category, updated_at = NOW()
     WHERE id = :id AND author_id = :author_id'
);
$stmt->execute([
    ':title'     => $clean['title'],
    ':content'   => $clean['content'],
    ':category'  => $clean['category'],
    ':id'        => $id,
    ':author_id' => $user['id'],
]);

json_response(200, ['message' => 'Announcement updated.']);