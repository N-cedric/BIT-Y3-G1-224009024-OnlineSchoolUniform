<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ParentModel.php';
require_once __DIR__ . '/../models/UserModel.php';

requireCsrfToken();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Admin access required']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$parentId = (int) ($input['parent_id'] ?? 0);
$fullName = trim((string) ($input['full_name'] ?? ''));
$phone = trim((string) ($input['phone'] ?? ''));
$email = strtolower(trim((string) ($input['email'] ?? '')));

if ($parentId <= 0 || strlen($fullName) < 2 || strlen($phone) < 7 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid parent information']);
    exit;
}

try {
    $pdo->beginTransaction();
    $parents = new ParentModel($pdo);
    $userId = $parents->findUserId($parentId);
    if ($userId === null) {
        throw new RuntimeException('Parent not found');
    }

    $parents->update($parentId, $fullName, $phone);
    (new UserModel($pdo))->updateEmail($userId, $email);
    $pdo->commit();
    echo json_encode(['success' => true, 'message' => 'Parent updated']);
} catch (RuntimeException $exception) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => $exception->getMessage()]);
} catch (PDOException $exception) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => 'Email is already in use']);
}
