<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ProductModel.php';

$products = (new ProductModel($pdo))->getAll();
echo json_encode(['success' => true, 'products' => $products]);