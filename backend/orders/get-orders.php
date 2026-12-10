<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/OrderModel.php';

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

if (!isset($_SESSION['user_id'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Login required']);
    exit;
}

$userId = $_SESSION['role'] === 'parent' ? (int) $_SESSION['user_id'] : null;
$orders = (new OrderModel($pdo))->getForUser($userId);
echo json_encode(['success' => true, 'orders' => $orders]);