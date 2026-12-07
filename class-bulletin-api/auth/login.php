<?php
declare(strict_types=1);

require_once __DIR__ . '/../cors.php';
require_once __DIR__ . '/../config/db.php';

const MAX_FAILS_PER_EMAIL = 5;   // wrong passwords for one email ...
const MAX_FAILS_PER_IP    = 20;  // ... or from one computer, within 15 minutes

require_method('POST');
$data = read_json();

//sanitation
$email    = is_string($data['email'] ?? null) ? strtolower(trim($data['email'])) : '';
$password = is_string($data['password'] ?? null) ? $data['password'] : '';

//validation
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
    json_response(422, ['error' => 'Enter your email and password.']);
}

$db = get_db();
$ip = substr($_SERVER['REMOTE_ADDR'] ?? 'unknown', 0, 45);

// Keep the table small: forget attempts older than a day.
$db->exec("DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL '1 day'");

// Too many wrong passwords recently? Make the person wait.
//rate limiting
$recent = $db->prepare(
    "SELECT COUNT(*) FILTER (WHERE email = :email) AS by_email,
            COUNT(*) FILTER (WHERE ip = :ip)       AS by_ip
     FROM login_attempts
     WHERE attempted_at > NOW() - INTERVAL '15 minutes'"
);
$recent->execute([':email' => $email, ':ip' => $ip]);
$fails = $recent->fetch();

if ((int) $fails['by_email'] >= MAX_FAILS_PER_EMAIL || (int) $fails['by_ip'] >= MAX_FAILS_PER_IP) {
    json_response(429, ['error' => 'Too many failed attempts. Please try again in 15 minutes.']);
}


//for prevention sql injection
$stmt = $db->prepare('SELECT id, name, email, password, role FROM users WHERE email = :email');
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();


//error handling
if (!$user || !password_verify($password, $user['password'])) {
    $db->prepare('INSERT INTO login_attempts (email, ip) VALUES (:email, :ip)')
       ->execute([':email' => $email, ':ip' => $ip]);
    json_response(401, ['error' => 'Incorrect email or password.']);
}

// Correct password: forget the earlier mistakes.
$db->prepare('DELETE FROM login_attempts WHERE email = :email')->execute([':email' => $email]);

begin_user_session((int) $user['id'], $user['name'], $user['role']);

json_response(200, [
    'user' => ['id' => (int) $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']],
]);