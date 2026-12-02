<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../announcement_helpers.php';

require_method('POST');
$admin     = require_admin();
$data      = read_json();
$clean     = clean_post_input($data);
$link      = clean_link_input($data);
$due       = clean_due_date($data);
$newImages = read_new_images($data);

$db    = get_db();
$saved = []; // photo files written so far (removed again if something fails)

try {
    $db->beginTransaction();

    $stmt = $db->prepare(
        'INSERT INTO announcements (title, content, category, author_id, link_url, due_date)
         VALUES (:title, :content, :category, :author, :link, :due) RETURNING id'
    );
    $stmt->execute([
        ':title'    => $clean['title'],
        ':content'  => $clean['content'],
        ':category' => $clean['category'],
        ':author'   => $admin['id'],
        ':link'     => $link,
        ':due'      => $due,
    ]);
    $id = (int) $stmt->fetchColumn();

    add_post_images($db, $id, $newImages, 0, $saved);

    $db->commit();
} catch (Throwable $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    foreach ($saved as $file) {
        delete_announcement_image_file($file);
    }
    if ($e instanceof RuntimeException) {
        json_response(500, ['error' => $e->getMessage()]);
    }
    throw $e;
}

json_response(201, ['id' => $id, 'message' => 'Announcement posted.']);