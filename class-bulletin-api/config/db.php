<?php
declare(strict_types=1);

const DB_HOST = 'ep-patient-shadow-bev7ke0m.c-9.us-east-2.aws.neon.tech';
const DB_PORT = '5432';
const DB_NAME = 'neondb';
const DB_USER = 'neondb_owner';
const DB_PASS = 'npg_mEUGsH5vCPc6';

function get_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $endpoint = explode('.', DB_HOST)[0];
    $dsn = sprintf("pgsql:host=%s;port=%s;dbname=%s;sslmode=require;options='endpoint=%s'", DB_HOST, DB_PORT, DB_NAME, $endpoint);

    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    return $pdo;
}