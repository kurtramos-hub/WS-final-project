<?php
declare(strict_types=1);

// Where announcement photos are saved on the server.
const ANNOUNCEMENT_IMG_DIR = __DIR__ . '/uploads/announcements';
const MAX_POST_IMAGES = 3;

// Full web address of a saved announcement photo.
// Call it from a file that is one folder deep (posts/, ...).
function announcement_image_url(string $file): string
{
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host   = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $base   = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? ''))), '/');
    return $scheme . '://' . $host . $base . '/uploads/announcements/' . rawurlencode($file);
}

// Checks the link. Only http and https are accepted. Returns null when there is no link.
function clean_link_input(array $data): ?string
{
    $raw = $data['link_url'] ?? null;
    if ($raw === null) {
        return null;
    }
    $link = is_string($raw) ? trim($raw) : '';
    if ($link === '') {
        return null;
    }

    $scheme = strtolower((string) parse_url($link, PHP_URL_SCHEME));
    $host   = (string) parse_url($link, PHP_URL_HOST);
    $valid  = strlen($link) <= 500
        && filter_var($link, FILTER_VALIDATE_URL) !== false
        && in_array($scheme, ['http', 'https'], true)
        && $host !== '';

    if (!$valid) {
        $msg = 'Enter a full link that starts with http:// or https://.';
        json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => ['link_url' => $msg]]);
    }
    return $link;
}

// The time zone used to decide what "today" is.
const APP_TIMEZONE = 'Asia/Manila';

// Checks the due date (YYYY-MM-DD). Returns null when there is none.
// A date before today is not allowed. When editing, keeping the date that is already saved ($existing) is fine.
function clean_due_date(array $data, ?string $existing = null): ?string
{
    $raw = $data['due_date'] ?? null;
    $value = is_string($raw) ? trim($raw) : '';
    if ($value === '') {
        return null;
    }
    if (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m)
        || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])
        || (int) $m[1] < 2000 || (int) $m[1] > 2100) {
        $msg = 'Choose a valid date.';
        json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => ['due_date' => $msg]]);
    }

    $today = (new DateTimeImmutable('now', new DateTimeZone(APP_TIMEZONE)))->format('Y-m-d');
    if ($value < $today && $value !== $existing) {
        $msg = 'The due date cannot be in the past. Choose today or a later date.';
        json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => ['due_date' => $msg]]);
    }
    return $value;
}

function image_error(string $msg): void
{
    json_response(422, ['error' => $msg, 'fields' => ['images' => $msg]]);
}

// Checks the NEW photos sent by the browser (base64). Returns [['bin' => ..., 'alt' => ...], ...].
function read_new_images(array $data): array
{
    $items = $data['images'] ?? [];
    if (!is_array($items) || $items === []) {
        return [];
    }
    if (count($items) > MAX_POST_IMAGES) {
        image_error('You can add up to ' . MAX_POST_IMAGES . ' photos.');
    }
    if (!function_exists('imagecreatefromstring')) {
        json_response(500, ['error' => 'Image support (GD) is not turned on in PHP.']);
    }

    $allowed = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP];
    $out = [];
    foreach ($items as $item) {
        $raw = is_array($item) && is_string($item['data'] ?? null) ? $item['data'] : '';
        $raw = preg_replace('#^data:image/(?:png|jpe?g|webp);base64,#i', '', $raw);
        $bin = base64_decode((string) $raw, true);

        if ($bin === false || $bin === '') {
            image_error('One of the photos could not be read.');
        }
        if (strlen($bin) > 3 * 1024 * 1024) {
            image_error('One of the photos is too big. Please choose a smaller one.');
        }
        $info = @getimagesizefromstring($bin);
        if ($info === false || !in_array($info[2], $allowed, true) || $info[0] > 8000 || $info[1] > 8000) {
            image_error('Use JPG, PNG, or WebP photos.');
        }

        $alt = is_string($item['alt'] ?? null) ? trim(strip_tags($item['alt'])) : '';
        $out[] = ['bin' => $bin, 'alt' => mb_substr($alt, 0, 200)];
    }
    return $out;
}

// The photos that are already saved and should stay: [['id' => 5, 'alt' => '...'], ...].
function read_kept_images(array $data): array
{
    $items = $data['keep_images'] ?? [];
    if (!is_array($items)) {
        return [];
    }
    $out  = [];
    $seen = [];
    foreach ($items as $item) {
        $id = is_array($item) ? filter_var($item['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]) : false;
        if ($id === false || $id === null || isset($seen[$id])) {
            image_error('Something is wrong with the photos. Please reload the page.');
        }
        $seen[$id] = true;
        $alt = is_string($item['alt'] ?? null) ? trim(strip_tags($item['alt'])) : '';
        $out[] = ['id' => $id, 'alt' => mb_substr($alt, 0, 200)];
    }
    return $out;
}

// Saves one photo as a fresh JPEG (max 1280 px). This also removes anything hidden in the file.
function save_image_file(string $bin): string
{
    $src = @imagecreatefromstring($bin);
    if ($src === false) {
        throw new RuntimeException('One of the photos could not be read.');
    }
    $w     = imagesx($src);
    $h     = imagesy($src);
    $scale = min(1, 1280 / max($w, $h));
    $nw    = max(1, (int) round($w * $scale));
    $nh    = max(1, (int) round($h * $scale));

    $out = imagecreatetruecolor($nw, $nh);
    imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
    imagecopyresampled($out, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);

    if (!is_dir(ANNOUNCEMENT_IMG_DIR) && !mkdir(ANNOUNCEMENT_IMG_DIR, 0755, true)) {
        throw new RuntimeException('Could not create the uploads folder.');
    }
    $file = bin2hex(random_bytes(12)) . '.jpg';
    if (!imagejpeg($out, ANNOUNCEMENT_IMG_DIR . '/' . $file, 82)) {
        throw new RuntimeException('Could not save the photo.');
    }
    return $file;
}

// Deletes a saved photo. Only names we generated ourselves are accepted.
function delete_announcement_image_file(?string $file): void
{
    if ($file === null || !preg_match('/^[a-f0-9]{24}\.jpg$/', $file)) {
        return;
    }
    $path = ANNOUNCEMENT_IMG_DIR . '/' . $file;
    if (is_file($path)) {
        @unlink($path);
    }
}

// Saves the files and adds a row for each. $saved collects the file names (to clean up if something fails).
function add_post_images(PDO $db, int $postId, array $images, int $startPosition, array &$saved): void
{
    $ins = $db->prepare(
        'INSERT INTO announcement_images (announcement_id, filename, alt, position)
         VALUES (:post, :file, :alt, :pos)'
    );
    $pos = $startPosition;
    foreach ($images as $img) {
        $file    = save_image_file($img['bin']);
        $saved[] = $file;
        $ins->execute([':post' => $postId, ':file' => $file, ':alt' => $img['alt'], ':pos' => $pos]);
        $pos++;
    }
}

// Photos of many announcements at once: [postId => [['id' => .., 'url' => .., 'alt' => ..], ...]]
function load_images_for_posts(PDO $db, array $postIds): array
{
    if ($postIds === []) {
        return [];
    }
    $marks = implode(',', array_fill(0, count($postIds), '?'));
    $stmt  = $db->prepare(
        "SELECT id, announcement_id, filename, alt
         FROM announcement_images
         WHERE announcement_id IN ($marks)
         ORDER BY position, id"
    );
    $stmt->execute(array_values($postIds));

    $out = [];
    foreach ($stmt->fetchAll() as $row) {
        $out[(int) $row['announcement_id']][] = [
            'id'  => (int) $row['id'],
            'url' => announcement_image_url($row['filename']),
            'alt' => $row['alt'],
        ];
    }
    return $out;
}