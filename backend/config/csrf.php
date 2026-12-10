<?php
require_once __DIR__ . '/database.php';

echo json_encode([
    'success' => true,
    'csrf_token' => $_SESSION['csrf_token'],
]);
