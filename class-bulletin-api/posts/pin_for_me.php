<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('PUT');
$user = require_login();
$data = read_json();
$id   = read_id($data);

if (!is_bool($data['pinned'] ?? null)) {
    json_response(422, ['error' => 'Invalid pin value.']);
}

$db = get_db();

$check = $db->prepare('SELECT 1 FROM announcements WHERE id = :id');
$check->execute([':id' => $id]);
if (!$check->fetchColumn()) {
    json_response(404, ['error' => 'Announcement not found.']);
}

if ($data['pinned']) {
    $stmt = $db->prepare(
        'INSERT INTO pinned_announcements (user_id, announcement_id)
         VALUES (:user_id, :id)
         ON CONFLICT DO NOTHING'
    );
} else {
    $stmt = $db->prepare('DELETE FROM pinned_announcements WHERE user_id = :user_id AND announcement_id = :id');
}
$stmt->execute([':user_id' => $user['id'], ':id' => $id]);

json_response(200, ['message' => $data['pinned'] ? 'Pinned for you.' : 'Unpinned.']);