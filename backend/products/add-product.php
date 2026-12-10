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

$input = $_POST;
if (!$input) {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
}
$name = trim((string) ($input['name'] ?? ''));
$size = trim((string) ($input['size'] ?? ''));
$price = (float) ($input['price'] ?? 0);
$stock = (int) ($input['stock'] ?? 0);

if ($name === '' || $size === '' || $price <= 0 || $stock < 0) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid product information']);
    exit;
}

try {
    $products = new ProductModel($pdo);
    $image = storeProductImage($_FILES['image'] ?? []);

    $lockName = 'uniform_ordering_product_id_allocator';
    $lockAcquired = $products->acquireIdLock($lockName);

    if (!$lockAcquired) {
        removeProductImage($image);
        $image = '';
        http_response_code(503);
        echo json_encode(['success' => false, 'message' => 'Unable to reserve a product number. Please try again.']);
    } else {
        $productId = $products->nextAvailableId();
        $products->create($productId, $name, $size, $price, $stock, $image !== '' ? $image : null);
        echo json_encode(['success' => true, 'message' => 'Product added']);
    }
} catch (RuntimeException $exception) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => $exception->getMessage()]);
} catch (PDOException $exception) {
    if (isset($image) && $image !== '') {
        removeProductImage($image);
    }
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to add product']);
} finally {
    if (isset($lockAcquired) && $lockAcquired) {
        $products->releaseIdLock($lockName);
    }
}