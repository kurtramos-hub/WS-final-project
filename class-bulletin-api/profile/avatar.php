<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../avatar_helpers.php';

$session = require_login();
$method  = $_SERVER['REQUEST_METHOD'] ?? '';
$db      = get_db();

$find = $db->prepare('SELECT avatar FROM users WHERE id = :id');
$find->execute([':id' => $session['id']]);
$old = $find->fetchColumn();
if ($old === false) {
    json_response(401, ['error' => 'Please log in first.']);
}

// ---- Remove the picture ----
if ($method === 'DELETE') {
    $db->prepare('UPDATE users SET avatar = NULL WHERE id = :id')->execute([':id' => $session['id']]);
    delete_avatar_file($old);
    json_response(200, ['message' => 'Photo removed.', 'avatar_url' => null]);
}

if ($method !== 'POST') {
    json_response(405, ['error' => 'Method not allowed.']);
}

// ---- Upload a picture (sent as a base64 image inside the JSON) ----
if (!function_exists('imagecreatefromstring')) {
    json_response(500, ['error' => 'Image support (GD) is not turned on in PHP.']);
}

$data = read_json();
$raw  = is_string($data['image'] ?? null) ? $data['image'] : '';
$raw  = preg_replace('#^data:image/(?:png|jpe?g|webp);base64,#i', '', $raw);
$bin  = base64_decode((string) $raw, true);

if ($bin === false || $bin === '') {
    json_response(422, ['error' => 'That file could not be read as an image.']);
}
if (strlen($bin) > 3 * 1024 * 1024) {
    json_response(422, ['error' => 'The photo is too big. Please choose a smaller one.']);
}

$info = @getimagesizefromstring($bin);
$allowed = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP];
if ($info === false || !in_array($info[2], $allowed, true) || $info[0] > 6000 || $info[1] > 6000) {
    json_response(422, ['error' => 'Use a JPG, PNG, or WebP photo.']);
}

$src = @imagecreatefromstring($bin);
if ($src === false) {
    json_response(422, ['error' => 'That file could not be read as an image.']);
}

// Crop to a centered square and save a fresh JPEG (this also removes anything hidden in the file).
$w    = imagesx($src);
$h    = imagesy($src);
$side = min($w, $h);
$size = min(400, $side);
$out  = imagecreatetruecolor($size, $size);
imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
imagecopyresampled($out, $src, 0, 0, (int) (($w - $side) / 2), (int) (($h - $side) / 2), $size, $size, $side, $side);

if (!is_dir(AVATAR_DIR) && !mkdir(AVATAR_DIR, 0755, true)) {
    json_response(500, ['error' => 'Could not create the uploads folder.']);
}

$file = $session['id'] . '_' . bin2hex(random_bytes(8)) . '.jpg';
if (!imagejpeg($out, AVATAR_DIR . '/' . $file, 85)) {
    json_response(500, ['error' => 'Could not save the photo.']);
}

$db->prepare('UPDATE users SET avatar = :avatar WHERE id = :id')
   ->execute([':avatar' => $file, ':id' => $session['id']]);
delete_avatar_file($old);

json_response(200, ['message' => 'Photo updated.', 'avatar_url' => avatar_url($file)]);