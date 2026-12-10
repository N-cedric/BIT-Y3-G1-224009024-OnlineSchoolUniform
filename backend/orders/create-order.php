<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/OrderModel.php';

requireCsrfToken();

if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'parent') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Parent login required']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$productId = (int) ($input['product_id'] ?? 0);
$quantity = (int) ($input['quantity'] ?? 0);

if ($productId <= 0 || $quantity <= 0) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid order']);
    exit;
}

try {
    (new OrderModel($pdo))->createForUser((int) $_SESSION['user_id'], $productId, $quantity);
    echo json_encode(['success' => true, 'message' => 'Order placed']);
} catch (RuntimeException | PDOException $exception) {
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => $exception->getMessage()]);
}