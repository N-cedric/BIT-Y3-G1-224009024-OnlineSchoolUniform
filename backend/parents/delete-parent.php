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
if ($parentId <= 0) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid parent']);
    exit;
}

try {
    $parents = new ParentModel($pdo);
    if ($parents->hasOrders($parentId)) {
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'A parent with order history cannot be removed']);
        exit;
    }

    $userId = $parents->findUserId($parentId);
    if ($userId === null) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Parent not found']);
        exit;
    }

    $pdo->beginTransaction();
    $parents->delete($parentId);
    (new UserModel($pdo))->delete($userId);
    $pdo->commit();
    echo json_encode(['success' => true, 'message' => 'Parent removed']);
} catch (PDOException $exception) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to remove parent']);
}
