<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('PUT');
require_admin();
$data  = read_json();
$id    = read_id($data);
$clean = clean_post_input($data);

$stmt = get_db()->prepare(
    'UPDATE announcements
     SET title = :title, content = :content, category = :category, updated_at = NOW()
     WHERE id = :id'
);
$stmt->execute([
    ':title'    => $clean['title'],
    ':content'  => $clean['content'],
    ':category' => $clean['category'],
    ':id'       => $id,
]);

if ($stmt->rowCount() === 0) {
    json_response(404, ['error' => 'Announcement not found.']);
}

json_response(200, ['message' => 'Announcement updated.']);