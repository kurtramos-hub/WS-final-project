<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

require_method('GET');

$token = is_string($_GET['token'] ?? null) ? $_GET['token'] : '';
if (!preg_match('/^[a-f0-9]{64}$/', $token)) {
    json_response(200, ['valid' => false]);
}

$stmt = get_db()->prepare(
    'SELECT 1 FROM password_resets WHERE token_hash = :hash AND used_at IS NULL AND expires_at > NOW()'
);
$stmt->execute([':hash' => hash('sha256', $token)]);

json_response(200, ['valid' => (bool) $stmt->fetchColumn()]);