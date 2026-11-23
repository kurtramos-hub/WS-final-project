<?php
declare(strict_types=1);

// Where profile pictures are saved on the server.
const AVATAR_DIR = __DIR__ . '/uploads/avatars';

// Full web address of a saved profile picture, or null when the user has none.
// Call it from a file that is one folder deep (auth/, profile/, ...).
function avatar_url(?string $file): ?string
{
    if ($file === null || $file === '') {
        return null;
    }
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host   = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $base   = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? ''))), '/');
    return $scheme . '://' . $host . $base . '/uploads/avatars/' . rawurlencode($file);
}

// Deletes an old picture. Only names we generated ourselves are accepted.
function delete_avatar_file(?string $file): void
{
    if ($file === null || !preg_match('/^[0-9]+_[a-f0-9]{16}\.jpg$/', $file)) {
        return;
    }
    $path = AVATAR_DIR . '/' . $file;
    if (is_file($path)) {
        @unlink($path);
    }
}