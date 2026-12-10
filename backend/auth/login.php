<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/UserModel.php';

requireCsrfToken();

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$email = strtolower(trim((string) ($input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');

$user = (new UserModel($pdo))->findByEmail($email);

if (!$user || !password_verify($password, $user['password_hash'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
    exit;
}

$_SESSION['user_id'] = (int) $user['user_id'];
$_SESSION['role'] = $user['role'];
$_SESSION['username'] = $user['username'];
session_regenerate_id(true);

echo json_encode([
    'success' => true,
    'role' => $user['role'],
    'redirect' => $user['role'] === 'admin'
        ? 'pages/admin/dashboard.html'
        : 'pages/parent/dashboard.html',
]);