<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('GET');
require_login();

$sql = 'SELECT a.id, a.title, a.category, a.created_at, a.updated_at, u.name AS author,
               (SELECT COUNT(*) FROM comments c WHERE c.announcement_id = a.id) AS comment_count
        FROM announcements a
        JOIN users u ON u.id = a.author_id';
$params = [];

$category = $_GET['category'] ?? '';
if ($category !== '') {
    if (!in_array($category, POST_CATEGORIES, true)) {
        json_response(422, ['error' => 'Invalid category.']);
    }
    $sql .= ' WHERE a.category = :category';
    $params[':category'] = $category;
}
$sql .= ' ORDER BY a.created_at DESC';

$stmt = get_db()->prepare($sql);
$stmt->execute($params);
$posts = $stmt->fetchAll();

foreach ($posts as &$p) {
    $p['id'] = (int) $p['id'];
    $p['comment_count'] = (int) $p['comment_count'];
}
unset($p);

json_response(200, ['posts' => $posts]);