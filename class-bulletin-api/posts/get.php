<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../announcement_helpers.php';

require_method('GET');
$user = require_login();
$id = read_id();

$db = get_db();

$stmt = $db->prepare(
    'SELECT a.id, a.title, a.content, a.category, a.link_url, a.due_date, a.created_at, a.updated_at,
            a.author_id, u.name AS author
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
// "mine" is true only for the admin who posted it.
$post['mine'] = (int) $post['author_id'] === $user['id'];
unset($post['author_id']);
$post['images'] = load_images_for_posts($db, [$post['id']])[$post['id']] ?? [];

json_response(200, ['post' => $post]);