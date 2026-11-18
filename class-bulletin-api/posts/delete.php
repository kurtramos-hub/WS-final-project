<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('DELETE');
require_admin();
$id = read_id(read_json());

$stmt = get_db()->prepare('DELETE FROM announcements WHERE id = :id');
$stmt->execute([':id' => $id]);

if ($stmt->rowCount() === 0) {
    json_response(404, ['error' => 'Announcement not found.']);
}

json_response(200, ['message' => 'Announcement deleted.']);