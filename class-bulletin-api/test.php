<?php
require __DIR__ . '/config/db.php';
try {
    $n = get_db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
    echo "Connected! Users in table: $n";
} catch (Throwable $e) {
    echo 'Failed: ' . $e->getMessage();
}