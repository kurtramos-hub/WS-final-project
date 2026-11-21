<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('GET');
$user = require_login();

$sql = 'SELECT a.id, a.title, a.content, a.category, a.created_at, a.updated_at,
               a.pinned::int AS pinned,
               (EXISTS (SELECT 1 FROM pinned_announcements pa
                        WHERE pa.announcement_id = a.id AND pa.user_id = :uid))::int AS my_pin,
               a.author_id, u.name AS author,
               (SELECT COUNT(*) FROM comments c WHERE c.announcement_id = a.id) AS comment_count
        FROM announcements a
        JOIN users u ON u.id = a.author_id';
$params = [':uid' => $user['id']];

$category = $_GET['category'] ?? '';
if ($category !== '') {
    if (!in_array($category, POST_CATEGORIES, true)) {
        json_response(422, ['error' => 'Invalid category.']);
    }
    $sql .= ' WHERE a.category = :category';
    $params[':category'] = $category;
}
// Pinned announcements always come first, then newest.
$sql .= ' ORDER BY a.pinned DESC, a.created_at DESC';

$stmt = get_db()->prepare($sql);
$stmt->execute($params);
$posts = $stmt->fetchAll();

foreach ($posts as &$p) {
    $p['id'] = (int) $p['id'];
    $p['comment_count'] = (int) $p['comment_count'];
    $p['pinned'] = (int) $p['pinned'] === 1;
    $p['my_pin'] = (int) $p['my_pin'] === 1; // pinned by the person who is logged in
    // "mine" is true only for the admin who posted it. The UI uses it to show Edit/Delete.
    $p['mine'] = (int) $p['author_id'] === $user['id'];
    unset($p['author_id']);
}
unset($p);

json_response(200, ['posts' => $posts]);