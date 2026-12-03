<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('GET');
$user = require_login(false); // the automatic refresh does not count as activity

$db = get_db();

$stmt = $db->prepare(
    'SELECT id, type, message, announcement_id, is_read::int AS is_read, created_at
     FROM notifications
     WHERE user_id = :user_id
     ORDER BY created_at DESC, id DESC
     LIMIT 30'
);
$stmt->execute([':user_id' => $user['id']]);
$items = $stmt->fetchAll();

foreach ($items as &$n) {
    $n['id'] = (int) $n['id'];
    $n['announcement_id'] = $n['announcement_id'] !== null ? (int) $n['announcement_id'] : null;
    $n['is_read'] = (int) $n['is_read'] === 1;
}
unset($n);

$count = $db->prepare('SELECT COUNT(*) FROM notifications WHERE user_id = :user_id AND is_read = false');
$count->execute([':user_id' => $user['id']]);

json_response(200, [
    'notifications' => $items,
    'unread_count'  => (int) $count->fetchColumn(),
]);