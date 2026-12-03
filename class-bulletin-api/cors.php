<?php
declare(strict_types=1);

require_once __DIR__ . '/helpers.php';

ini_set('display_errors', '0');
error_reporting(E_ALL);
header_remove('X-Powered-By'); // do not tell visitors which PHP version runs here

set_exception_handler(function (Throwable $e) {
    error_log((string) $e);
    json_response(500, [
        'error' => 'Something went wrong. Please try again.',
    ]);
});

// Fatal errors skip the handler above, so catch them here and never show PHP details.
register_shutdown_function(function () {
    $err = error_get_last();
    if ($err && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        error_log($err['message'] . ' in ' . $err['file'] . ':' . $err['line']);
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }
        echo json_encode(['error' => 'Something went wrong. Please try again.']);
    }
});

$allowedOrigins = ['http://localhost:3000'];
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');   // the browser must trust the content type we send
header('Cache-Control: no-store');           // private data is never kept in the browser cache

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}