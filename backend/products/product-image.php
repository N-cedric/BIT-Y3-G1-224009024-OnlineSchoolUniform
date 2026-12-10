<?php
function storeProductImage(array $file): string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return '';
    }

    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Image upload failed. Please try again.');
    }

    if (($file['size'] ?? 0) > 5 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'] ?? '')) {
        throw new RuntimeException('Choose an image smaller than 5 MB.');
    }

    $imageInfo = @getimagesize($file['tmp_name']);
    $mimeType = $imageInfo['mime'] ?? '';
    $extensions = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($extensions[$mimeType])) {
        throw new RuntimeException('Upload a JPG, PNG, or WebP image.');
    }

    $directory = dirname(__DIR__, 2) . '/assets/images/products';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        throw new RuntimeException('Unable to prepare product image storage.');
    }

    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mimeType];
    if (!move_uploaded_file($file['tmp_name'], $directory . '/' . $filename)) {
        throw new RuntimeException('Unable to save the uploaded product image.');
    }

    return 'assets/images/products/' . $filename;
}

function removeProductImage(string $imagePath): void
{
    if (!preg_match('#^assets/images/products/[a-f0-9]{32}\.(?:jpg|png|webp)$#', $imagePath)) {
        return;
    }

    $filePath = dirname(__DIR__, 2) . '/' . $imagePath;
    if (is_file($filePath) && !unlink($filePath)) {
        error_log('Unable to remove product image: ' . $filePath);
    }
}
