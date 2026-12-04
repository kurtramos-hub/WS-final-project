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

// A session ends after 30 minutes without activity, or 8 hours after logging in.
const SESSION_IDLE_SECONDS = 30 * 60;
const SESSION_MAX_SECONDS  = 8 * 60 * 60;

function start_secure_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        ini_set('session.use_strict_mode', '1');   // refuse session ids the server did not make
        ini_set('session.use_only_cookies', '1');  // never accept a session id from the web address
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

// Starts a brand new session for a person who just logged in or registered.
function begin_user_session(int $id, string $name, string $role): void
{
    start_secure_session();
    session_regenerate_id(true); // new session id, so an old one cannot be reused
    $_SESSION['user_id']     = $id;
    $_SESSION['name']        = $name;
    $_SESSION['role']        = $role;
    $_SESSION['created_at']  = time();
    $_SESSION['last_active'] = time();
    $_SESSION['checked_at']  = time();
}

// Ends the session completely, including the cookie in the browser.
function end_session(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
}

// The database is asked about the person again only once a minute.
// (Asking on every request made the pages slow, because the database is far away.)
const SESSION_RECHECK_SECONDS = 60;

// Checks the session itself, without the database: someone is logged in, and the session
// is not idle or too old. Returns the user id, or null. Old sessions are ended here.
// $touch = false: this request does not count as activity (used by the background notification check).
function session_alive(bool $touch = true): ?int
{
    start_secure_session();
    if (empty($_SESSION['user_id'])) {
        return null;
    }

    $now     = time();
    $created = (int) ($_SESSION['created_at'] ?? $now);
    $last    = (int) ($_SESSION['last_active'] ?? $now);
    if ($now - $last > SESSION_IDLE_SECONDS || $now - $created > SESSION_MAX_SECONDS) {
        end_session();
        return null;
    }

    $_SESSION['created_at']  = $created;
    $_SESSION['last_active'] = $touch ? $now : $last;
    return (int) $_SESSION['user_id'];
}

// Returns the logged-in person, or null. At most once a minute it checks the database again,
// so a deleted account cannot keep using an old session for long.
function current_session_user(bool $touch = true): ?array
{
    $id = session_alive($touch);
    if ($id === null) {
        return null;
    }

    $now = time();
    if ($now - (int) ($_SESSION['checked_at'] ?? 0) > SESSION_RECHECK_SECONDS) {
        $stmt = get_db()->prepare('SELECT id, name, role FROM users WHERE id = :id');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            end_session();
            return null;
        }
        $_SESSION['name']       = $row['name'];
        $_SESSION['role']       = $row['role'];
        $_SESSION['checked_at'] = $now;
    }

    return ['id' => $id, 'name' => $_SESSION['name'], 'role' => $_SESSION['role']];
}

// Stops the request unless someone is logged in. Returns the session user.
function require_login(bool $touch = true): array
{
    $user = current_session_user($touch);
    if ($user === null) {
        json_response(401, ['error' => 'Please log in first.']);
    }
    return $user;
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

// ---- Comments and profile pictures ----

// Needed for the commenter's profile picture.
require_once __DIR__ . '/avatar_helpers.php';

// Validates and sanitizes comment text. Sends a 422 if anything is wrong.
function clean_comment_input(array $data): string
{
    $content = is_string($data['comment'] ?? null) ? $data['comment'] : ($data['content'] ?? '');
    $content = is_string($content) ? trim(strip_tags($content)) : '';

    if (mb_strlen($content) < 1 || mb_strlen($content) > 1000) {
        json_response(422, ['error' => 'Comment must be 1 to 1000 characters.']);
    }
    return $content;
}

// Reads the announcement id (post_id) from the JSON body or the query string.
function read_post_id(array $data): int
{
    $id = filter_var($data['post_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false || $id === null) {
        json_response(400, ['error' => 'Invalid announcement id.']);
    }
    return $id;
}

// Reads a positive integer comment id from the JSON body.
function read_comment_id(array $data): int
{
    $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false || $id === null) {
        json_response(400, ['error' => 'Invalid comment id.']);
    }
    return $id;
}

// Reads the id of the comment being replied to.
function read_parent_id(array $data): int
{
    $id = filter_var($data['parent_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false || $id === null) {
        json_response(400, ['error' => 'Invalid comment to reply to.']);
    }
    return $id;
}

// Shapes one comment row for the frontend. "mine" tells the UI to show Edit/Delete.
function format_comment(array $row, int $currentUserId): array
{
    return [
        'id'         => (int) $row['id'],
        'parent_id'  => $row['parent_id'] !== null ? (int) $row['parent_id'] : null,
        'content'    => $row['content'],
        'author'     => $row['author'],
        'role'       => $row['role'],
        'avatar_url' => avatar_url($row['avatar'] ?? null),
        'created_at' => $row['created_at'],
        'mine'       => (int) $row['user_id'] === $currentUserId,
        // You can delete your own comments, and any comment on an announcement you posted.
        'can_delete' => (int) $row['user_id'] === $currentUserId
            || (isset($row['post_author']) && (int) $row['post_author'] === $currentUserId),
    ];
}

function find_comment(int $id, int $currentUserId): ?array
{
    $stmt = get_db()->prepare(
        'SELECT c.id, c.parent_id, c.user_id, c.comment AS content, c.created_at,
                u.name AS author, u.role, u.avatar, a.author_id AS post_author
         FROM comments c
         JOIN users u ON u.id = c.user_id
         JOIN announcements a ON a.id = c.announcement_id
         WHERE c.id = :id'
    );
    $stmt->execute([':id' => $id]);
    $row = $stmt->fetch();
    return $row ? format_comment($row, $currentUserId) : null;
}