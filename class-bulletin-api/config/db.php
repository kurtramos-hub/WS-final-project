<?php
declare(strict_types=1);

const DB_HOST = 'ep-patient-shadow-bev7ke0m.c-9.us-east-2.aws.neon.tech';
const DB_PORT = '5432';
const DB_NAME = 'neondb';
const DB_USER = 'neondb_owner';
const DB_PASS = 'npg_W0yT9aXfnmZC';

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

    $endpoint = explode('.', $c['host'])[0];
    $dsn = sprintf(
        "pgsql:host=%s;port=%s;dbname=%s;sslmode=require;options='endpoint=%s'",
        $c['host'], $c['port'], $c['name'], $endpoint
    );

    $pdo = new PDO($dsn, $c['user'], $c['pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    return $pdo;
}