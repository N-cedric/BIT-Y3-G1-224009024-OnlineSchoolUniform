<?php
declare(strict_types=1);

final class OrderModel
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function createForUser(int $userId, int $productId, int $quantity): void
    {
        $this->pdo->beginTransaction();

        try {
            $parentStatement = $this->pdo->prepare('SELECT parent_id FROM parents WHERE user_id = ?');
            $parentStatement->execute([$userId]);
            $parentId = $parentStatement->fetchColumn();
            if ($parentId === false) {
                throw new RuntimeException('Parent profile not found');
            }

            $productStatement = $this->pdo->prepare(
                'SELECT product_id, stock FROM products WHERE product_id = ? FOR UPDATE'
            );
            $productStatement->execute([$productId]);
            $product = $productStatement->fetch();
            if (!$product) {
                throw new RuntimeException('Uniform not found');
            }

            $reservedStatement = $this->pdo->prepare(
                "SELECT COALESCE(SUM(quantity), 0) FROM orders
                 WHERE product_id = ? AND status IN ('Pending', 'Processing')"
            );
            $reservedStatement->execute([$productId]);
            $reservedQuantity = (int) $reservedStatement->fetchColumn();
            if ((int) $product['stock'] - $reservedQuantity < $quantity) {
                throw new RuntimeException('Insufficient stock');
            }

            $orderStatement = $this->pdo->prepare(
                'INSERT INTO orders (parent_id, product_id, quantity, status) VALUES (?, ?, ?, "Pending")'
            );
            $orderStatement->execute([(int) $parentId, $productId, $quantity]);
            $this->pdo->commit();
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    public function getForUser(?int $userId): array
    {
        $sql = 'SELECT o.order_id, o.quantity, ROUND(o.quantity * pr.price, 2) AS total,
                       o.status, o.created_at, p.full_name AS parent_name,
                       pr.name AS product_name, pr.size, pr.image
                FROM orders o
                JOIN parents p ON p.parent_id = o.parent_id
                JOIN products pr ON pr.product_id = o.product_id';

        if ($userId === null) {
            $statement = $this->pdo->query($sql . ' ORDER BY o.created_at DESC');
        } else {
            $statement = $this->pdo->prepare(
                $sql . ' WHERE p.user_id = ? ORDER BY o.created_at DESC'
            );
            $statement->execute([$userId]);
        }

        return $statement->fetchAll();
    }

    public function updateStatus(int $orderId, string $status): bool
    {
        $this->pdo->beginTransaction();

        try {
            $orderStatement = $this->pdo->prepare(
                'SELECT product_id, quantity, status FROM orders WHERE order_id = ? FOR UPDATE'
            );
            $orderStatement->execute([$orderId]);
            $order = $orderStatement->fetch();
            if (!$order) {
                $this->pdo->rollBack();
                return false;
            }

            $productId = (int) $order['product_id'];
            $productStatement = $this->pdo->prepare(
                'SELECT stock FROM products WHERE product_id = ? FOR UPDATE'
            );
            $productStatement->execute([$productId]);
            $product = $productStatement->fetch();
            if (!$product) {
                throw new RuntimeException('Product not found for this order');
            }

            $quantity = (int) $order['quantity'];
            $currentStatus = $order['status'];
            $currentStock = (int) $product['stock'];

            if ($status === 'Completed' && $currentStatus !== 'Completed') {
                $reservedQuantity = $this->getReservedQuantity($productId, $orderId);
                if ($currentStock - $reservedQuantity < $quantity) {
                    throw new RuntimeException('Insufficient stock to complete this order');
                }

                $stockStatement = $this->pdo->prepare(
                    'UPDATE products SET stock = stock - ? WHERE product_id = ?'
                );
                $stockStatement->execute([$quantity, $productId]);
            } elseif (
                $currentStatus === 'Cancelled' &&
                in_array($status, ['Pending', 'Processing'], true)
            ) {
                $reservedQuantity = $this->getReservedQuantity($productId, $orderId);
                if ($currentStock - $reservedQuantity < $quantity) {
                    throw new RuntimeException('Insufficient stock to reopen this order');
                }
            } elseif ($currentStatus === 'Completed' && $status !== 'Completed') {
                $stockStatement = $this->pdo->prepare(
                    'UPDATE products SET stock = stock + ? WHERE product_id = ?'
                );
                $stockStatement->execute([$quantity, $productId]);
            }

            $statusStatement = $this->pdo->prepare(
                'UPDATE orders SET status = ? WHERE order_id = ?'
            );
            $statusStatement->execute([$status, $orderId]);
            $this->pdo->commit();

            return true;
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    public function delete(int $orderId): bool
    {
        $this->pdo->beginTransaction();

        try {
            $orderStatement = $this->pdo->prepare(
                'SELECT product_id, quantity, status FROM orders WHERE order_id = ? FOR UPDATE'
            );
            $orderStatement->execute([$orderId]);
            $order = $orderStatement->fetch();
            if (!$order) {
                $this->pdo->rollBack();
                return false;
            }

            $productId = (int) $order['product_id'];
            $productStatement = $this->pdo->prepare(
                'SELECT stock FROM products WHERE product_id = ? FOR UPDATE'
            );
            $productStatement->execute([$productId]);
            if (!$productStatement->fetch()) {
                throw new RuntimeException('Product not found for this order');
            }

            if ($order['status'] === 'Completed') {
                $stockStatement = $this->pdo->prepare(
                    'UPDATE products SET stock = stock + ? WHERE product_id = ?'
                );
                $stockStatement->execute([(int) $order['quantity'], $productId]);
            }

            $deleteStatement = $this->pdo->prepare('DELETE FROM orders WHERE order_id = ?');
            $deleteStatement->execute([$orderId]);
            $this->pdo->commit();

            return true;
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    private function getReservedQuantity(int $productId, int $excludedOrderId): int
    {
        $statement = $this->pdo->prepare(
            "SELECT COALESCE(SUM(quantity), 0) FROM orders
             WHERE product_id = ? AND order_id <> ? AND status IN ('Pending', 'Processing')"
        );
        $statement->execute([$productId, $excludedOrderId]);

        return (int) $statement->fetchColumn();
    }
}
