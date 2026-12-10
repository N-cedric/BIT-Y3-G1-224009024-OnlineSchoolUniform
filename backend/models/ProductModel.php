<?php
declare(strict_types=1);

final class ProductModel
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function getAll(): array
    {
        $statement = $this->pdo->query(
            'SELECT product_id, name, size, price, stock, image FROM products ORDER BY product_id'
        );

        return $statement->fetchAll();
    }

    public function search(string $query): array
    {
        $term = '%' . $query . '%';
        $statement = $this->pdo->prepare(
            'SELECT product_id, name, size, price, stock, image
             FROM products
             WHERE name LIKE ? OR size LIKE ?
             ORDER BY name
             LIMIT 20'
        );
        $statement->execute([$term, $term]);

        return $statement->fetchAll();
    }

    public function find(int $productId): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT product_id, name, size, price, stock, image FROM products WHERE product_id = ?'
        );
        $statement->execute([$productId]);
        $product = $statement->fetch();

        return $product ?: null;
    }

    public function hasOrders(int $productId): bool
    {
        $statement = $this->pdo->prepare('SELECT 1 FROM orders WHERE product_id = ? LIMIT 1');
        $statement->execute([$productId]);

        return (bool) $statement->fetchColumn();
    }

    public function acquireIdLock(string $lockName): bool
    {
        $statement = $this->pdo->prepare('SELECT GET_LOCK(?, 5)');
        $statement->execute([$lockName]);

        return (int) $statement->fetchColumn() === 1;
    }

    public function nextAvailableId(): int
    {
        $statement = $this->pdo->query(
            'SELECT MIN(candidate) FROM (
                SELECT 1 AS candidate
                WHERE NOT EXISTS (SELECT 1 FROM products WHERE product_id = 1)
                UNION ALL
                SELECT current_product.product_id + 1
                FROM products AS current_product
                LEFT JOIN products AS next_product
                    ON next_product.product_id = current_product.product_id + 1
                WHERE next_product.product_id IS NULL
            ) AS available_ids'
        );

        return (int) $statement->fetchColumn();
    }

    public function create(
        int $productId,
        string $name,
        string $size,
        float $price,
        int $stock,
        ?string $image
    ): void {
        $statement = $this->pdo->prepare(
            'INSERT INTO products (product_id, name, size, price, stock, image) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $statement->execute([$productId, $name, $size, $price, $stock, $image]);
    }

    public function update(
        int $productId,
        string $name,
        string $size,
        float $price,
        int $stock,
        ?string $image
    ): void {
        $statement = $this->pdo->prepare(
            'UPDATE products SET name = ?, size = ?, price = ?, stock = ?, image = ? WHERE product_id = ?'
        );
        $statement->execute([$name, $size, $price, $stock, $image, $productId]);
    }

    public function delete(int $productId): int
    {
        $statement = $this->pdo->prepare('DELETE FROM products WHERE product_id = ?');
        $statement->execute([$productId]);

        return $statement->rowCount();
    }

    public function releaseIdLock(string $lockName): void
    {
        $statement = $this->pdo->prepare('SELECT RELEASE_LOCK(?)');
        $statement->execute([$lockName]);
    }
}
