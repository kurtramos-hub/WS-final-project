<?php
declare(strict_types=1);

// The database login is kept in config/db_credentials.php, which is NOT saved in git.
// It works with Neon (online) and with a PostgreSQL installed on the same computer.
function get_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $file = __DIR__ . '/db_credentials.php';
    if (!is_file($file)) {
        // Goes to the server log only. The visitor just sees "Something went wrong".
        throw new RuntimeException('Missing config/db_credentials.php');
    }
    $c = require $file;

    $host    = (string) $c['host'];
    $sslmode = (string) ($c['sslmode'] ?? 'require'); // use 'disable' for a PostgreSQL on this computer

    // connect_timeout: give up after 5 seconds, so a blocked network does not freeze the pages.
    $dsn = sprintf(
        'pgsql:host=%s;port=%s;dbname=%s;sslmode=%s;connect_timeout=5',
        $host, $c['port'] ?? '5432', $c['name'], $sslmode
    );
    // Neon needs the first part of its address as the "endpoint".
    if (strpos($host, 'neon.tech') !== false) { // (strpos works on every PHP version)
        $dsn .= sprintf(";options='endpoint=%s'", explode('.', $host)[0]);
    }

    $pdo = new PDO($dsn, $c['user'], $c['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    return $pdo;
}