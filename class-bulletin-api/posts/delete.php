<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../announcement_helpers.php';

require_method('DELETE');
$user = require_admin();
$id = read_id(read_json());

$db = get_db();

$find = $db->prepare('SELECT author_id FROM announcements WHERE id = :id');
$find->execute([':id' => $id]);
$authorId = $find->fetchColumn();

if ($authorId === false) {
    json_response(404, ['error' => 'Announcement not found.']);
}
// Only the admin who posted it can delete it.
if ((int) $authorId !== $user['id']) {
    json_response(403, ['error' => 'You can only delete your own announcements.']);
}

// Remember the photo files, so they can be removed from the server too.
$imgs = $db->prepare('SELECT filename FROM announcement_images WHERE announcement_id = :id');
$imgs->execute([':id' => $id]);
$files = $imgs->fetchAll(PDO::FETCH_COLUMN);

$stmt = $db->prepare('DELETE FROM announcements WHERE id = :id AND author_id = :author_id');
$stmt->execute([':id' => $id, ':author_id' => $user['id']]);

foreach ($files as $file) {
    delete_announcement_image_file($file);
}

json_response(200, ['message' => 'Announcement deleted.']);