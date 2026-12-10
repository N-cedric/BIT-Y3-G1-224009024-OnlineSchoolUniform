<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/OrderModel.php';

requireCsrfToken();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Admin access required']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$orderId = (int) ($input['order_id'] ?? 0);
$status = (string) ($input['status'] ?? '');
$allowed = ['Pending', 'Processing', 'Completed', 'Cancelled'];

if ($orderId <= 0 || !in_array($status, $allowed, true)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid order status']);
    exit;
}

try {
    $orders = new OrderModel($pdo);
    if (!$orders->updateStatus($orderId, $status)) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Order not found']);
        exit;
    }
    echo json_encode(['success' => true, 'message' => 'Order status updated']);
} catch (RuntimeException $exception) {
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => $exception->getMessage()]);
} catch (PDOException $exception) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to update order status']);
}