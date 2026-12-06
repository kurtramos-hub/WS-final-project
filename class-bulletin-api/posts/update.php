<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../announcement_helpers.php';

require_method('PUT');
$user      = require_admin();
$data      = read_json();
$id        = read_id($data);
$clean     = clean_post_input($data);
$link      = clean_link_input($data);
$newImages = read_new_images($data);
$keep      = read_kept_images($data);

if (count($keep) + count($newImages) > MAX_POST_IMAGES) {
    image_error('You can have up to ' . MAX_POST_IMAGES . ' photos.');
}

$db = get_db();

$find = $db->prepare('SELECT author_id, due_date FROM announcements WHERE id = :id');
$find->execute([':id' => $id]);
$current = $find->fetch();

if (!$current) {
    json_response(404, ['error' => 'Announcement not found.']);
}
// Only the admin who posted it can edit it.
if ((int) $current['author_id'] !== $user['id']) {
    json_response(403, ['error' => 'You can only edit your own announcements.']);
}

// The due date cannot be in the past (the date that is already saved may stay).
$due = clean_due_date($data, $current['due_date']);

// The photos this announcement has now.
$cur = $db->prepare('SELECT id, filename FROM announcement_images WHERE announcement_id = :id');
$cur->execute([':id' => $id]);
$existing = [];
foreach ($cur->fetchAll() as $row) {
    $existing[(int) $row['id']] = $row['filename'];
}
foreach ($keep as $k) {
    if (!isset($existing[$k['id']])) {
        image_error('Something is wrong with the photos. Please reload the page.');
    }
}
$keepIds = array_column($keep, 'id');

$saved = []; // new files written so far (removed again if something fails)

try {
    $db->beginTransaction();

    $upd = $db->prepare(
        'UPDATE announcements
         SET title = :title, content = :content, category = :category, link_url = :link,
             due_date = :due, updated_at = NOW()
         WHERE id = :id AND author_id = :author_id'
    );
    $upd->execute([
        ':title'     => $clean['title'],
        ':content'   => $clean['content'],
        ':category'  => $clean['category'],
        ':link'      => $link,
        ':due'       => $due,
        ':id'        => $id,
        ':author_id' => $user['id'],
    ]);

    // Photos the admin removed
    $del = $db->prepare('DELETE FROM announcement_images WHERE id = :id AND announcement_id = :post');
    foreach ($existing as $imgId => $file) {
        if (!in_array($imgId, $keepIds, true)) {
            $del->execute([':id' => $imgId, ':post' => $id]);
        }
    }

    // Photos that stay (new description and order)
    $setAlt = $db->prepare('UPDATE announcement_images SET alt = :alt, position = :pos WHERE id = :id AND announcement_id = :post');
    $pos = 0;
    foreach ($keep as $k) {
        $setAlt->execute([':alt' => $k['alt'], ':pos' => $pos, ':id' => $k['id'], ':post' => $id]);
        $pos++;
    }

    // New photos
    add_post_images($db, $id, $newImages, $pos, $saved);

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

// Only now remove the files of the photos that were taken out.
foreach ($existing as $imgId => $file) {
    if (!in_array($imgId, $keepIds, true)) {
        delete_announcement_image_file($file);
    }
}

json_response(200, ['message' => 'Announcement updated.']);