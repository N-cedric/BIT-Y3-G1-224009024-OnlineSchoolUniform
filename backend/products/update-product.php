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
$productId = (int) ($input['product_id'] ?? 0);
$name = trim((string) ($input['name'] ?? ''));
$size = trim((string) ($input['size'] ?? ''));
$price = (float) ($input['price'] ?? 0);
$stock = (int) ($input['stock'] ?? 0);

if ($productId <= 0 || $name === '' || $size === '' || $price <= 0 || $stock < 0) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Invalid product information']);
    exit;
}

$products = new ProductModel($pdo);
$existingProduct = $products->find($productId);
if (!$existingProduct) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Product not found']);
    exit;
}

$newImage = '';
try {
    $newImage = storeProductImage($_FILES['image'] ?? []);
    $image = $newImage !== '' ? $newImage : $existingProduct['image'];
    $pdo->beginTransaction();

    $products->update($productId, $name, $size, $price, $stock, $image);

    $pdo->commit();
    if ($newImage !== '' && $existingProduct['image']) {
        removeProductImage($existingProduct['image']);
    }
    echo json_encode(['success' => true, 'message' => 'Product updated']);
} catch (RuntimeException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($newImage !== '') {
        removeProductImage($newImage);
    }
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => $exception->getMessage()]);
} catch (PDOException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($newImage !== '') {
        removeProductImage($newImage);
    }
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to update product']);
}