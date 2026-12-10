<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ParentModel.php';
require_once __DIR__ . '/../models/UserModel.php';

requireCsrfToken();

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$fullName = trim((string) ($input['full_name'] ?? ''));
$username = trim((string) ($input['username'] ?? ''));
$email = strtolower(trim((string) ($input['email'] ?? '')));
$phone = trim((string) ($input['phone'] ?? ''));
$password = (string) ($input['password'] ?? '');

if ($fullName === '' || strlen($username) < 3 || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || strlen($phone) < 7 || strlen($password) < 6
    || strlen($fullName) > 150 || strlen($username) > 100) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Complete every field and use at least 6 password characters']);
    exit;
}

try {
    $pdo->beginTransaction();
    $users = new UserModel($pdo);
    $userId = $users->create($username, $email, password_hash($password, PASSWORD_DEFAULT), 'parent');
    (new ParentModel($pdo))->create($userId, $fullName, $phone);
    $pdo->commit();

    echo json_encode(['success' => true, 'message' => 'Registration successful']);
} catch (PDOException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => 'Username or email already exists']);
}