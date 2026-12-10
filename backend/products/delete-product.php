<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ProductModel.php';
require_once __DIR__ . '/product-image.php';

requireCsrfToken();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Admin access required']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
$productId = (int) ($input['product_id'] ?? 0);

if ($productId <= 0) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid product']);
    exit;
}

$products = new ProductModel($pdo);
$product = $products->find($productId);
if (!$product) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Product not found']);
    exit;
}

if ($products->hasOrders($productId)) {
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => 'This product has order history and cannot be removed']);
    exit;
}

try {
    if ($products->delete($productId) === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Product not found']);
        exit;
    }

    if ($product['image']) {
        removeProductImage($product['image']);
    }
    echo json_encode(['success' => true, 'message' => 'Product removed']);
} catch (PDOException $exception) {
    if ($exception->getCode() === '23000') {
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => 'This product has order history and cannot be removed']);
        exit;
    }

    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to remove product']);
}