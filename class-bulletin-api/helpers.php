<?php
declare(strict_types=1);

const POST_CATEGORIES = ['Academic', 'Events', 'Deadlines', 'Urgent', 'General'];

function json_response(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        json_response(405, ['error' => 'Method not allowed.']);
    }
}

function read_json(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($data)) {
        json_response(400, ['error' => 'Invalid request.']);
    }
    return $data;
}

function start_secure_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path'     => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure'   => false, // set to true when you deploy with HTTPS
        ]);
        session_start();
    }
}

// Stops the request unless someone is logged in. Returns the session user.
function require_login(): array
{
    start_secure_session();
    if (empty($_SESSION['user_id'])) {
        json_response(401, ['error' => 'Please log in first.']);
    }
    return [
        'id'   => (int) $_SESSION['user_id'],
        'name' => $_SESSION['name'],
        'role' => $_SESSION['role'],
    ];
}

// Stops the request unless the logged-in user is an admin.
function require_admin(): array
{
    $user = require_login();
    if ($user['role'] !== 'admin') {
        json_response(403, ['error' => 'Only admins can do that.']);
    }
    return $user;
}

// Validates and sanitizes announcement input. Sends a 422 if anything is wrong.
function clean_post_input(array $data): array
{
    $title    = is_string($data['title'] ?? null) ? trim(strip_tags($data['title'])) : '';
    $content  = is_string($data['content'] ?? null) ? trim(strip_tags($data['content'])) : '';
    $category = is_string($data['category'] ?? null) ? trim($data['category']) : '';

    $errors = [];
    if (mb_strlen($title) < 3 || mb_strlen($title) > 200) {
        $errors['title'] = 'Title must be 3 to 200 characters.';
    }
    if (mb_strlen($content) < 5 || mb_strlen($content) > 5000) {
        $errors['content'] = 'Content must be 5 to 5000 characters.';
    }
    if (!in_array($category, POST_CATEGORIES, true)) {
        $errors['category'] = 'Choose a valid category.';
    }
    if ($errors) {
        json_response(422, ['error' => 'Please fix the highlighted fields.', 'fields' => $errors]);
    }
    return ['title' => $title, 'content' => $content, 'category' => $category];
}

// Reads a positive integer id from the JSON body or the query string.
function read_id(array $data = []): int
{
    $raw = $data['id'] ?? ($_GET['id'] ?? null);
    $id = filter_var($raw, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false || $id === null) {
        json_response(400, ['error' => 'Invalid announcement id.']);
    }
    return $id;
}