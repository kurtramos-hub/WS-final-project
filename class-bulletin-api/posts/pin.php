<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('PUT');
$user = require_admin();
$data = read_json();
$id   = read_id($data);

if (!is_bool($data['pinned'] ?? null)) {
    json_response(422, ['error' => 'Invalid pin value.']);
}
$pinned = $data['pinned'];

$db = get_db();

$find = $db->prepare('SELECT author_id FROM announcements WHERE id = :id');
$find->execute([':id' => $id]);
$authorId = $find->fetchColumn();

if ($authorId === false) {
    json_response(404, ['error' => 'Announcement not found.']);
}
// Same rule as edit and delete: only the admin who posted it can pin it.
if ((int) $authorId !== $user['id']) {
    json_response(403, ['error' => 'You can only pin your own announcements.']);
}

$stmt = $db->prepare('UPDATE announcements SET pinned = :pinned WHERE id = :id AND author_id = :author_id');
$stmt->bindValue(':pinned', $pinned, PDO::PARAM_BOOL);
$stmt->bindValue(':id', $id, PDO::PARAM_INT);
$stmt->bindValue(':author_id', $user['id'], PDO::PARAM_INT);
$stmt->execute();

json_response(200, ['message' => $pinned ? 'Announcement pinned.' : 'Announcement unpinned.']);