<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ProductModel.php';

header('Cache-Control: no-store');
$query = trim((string) ($_GET['q'] ?? ''));
$query = substr($query, 0, 100);

if ($query === '') {
    echo json_encode(['success' => true, 'products' => []]);
    exit;
}

echo json_encode([
    'success' => true,
    'products' => (new ProductModel($pdo))->search($query),
]);
