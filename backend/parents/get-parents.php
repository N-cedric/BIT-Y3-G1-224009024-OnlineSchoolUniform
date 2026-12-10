<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/ParentModel.php';

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Admin access required']);
    exit;
}

$parents = (new ParentModel($pdo))->getForAdmin();
echo json_encode(['success' => true, 'parents' => $parents]);