<?php
declare(strict_types=1);

const DB_HOST = 'postgresql://neondb_owner:npg_YuwStPmd9FI1@ep-patient-shadow-bev7ke0m-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
const DB_PORT = '5432';
const DB_NAME = 'ws-final-project';
const DB_USER = 'root';
const DB_PASS = '';

function get_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dsn = sprintf('pgsql:host=%s;port=%s;dbname=%s;sslmode=require', DB_HOST, DB_PORT, DB_NAME);

    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    return $pdo;
}