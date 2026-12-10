<?php
declare(strict_types=1);

final class ParentModel
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function create(int $userId, string $fullName, string $phone): void
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO parents (user_id, full_name, phone) VALUES (?, ?, ?)'
        );
        $statement->execute([$userId, $fullName, $phone]);
    }

    public function findUserId(int $parentId): ?int
    {
        $statement = $this->pdo->prepare('SELECT user_id FROM parents WHERE parent_id = ?');
        $statement->execute([$parentId]);
        $userId = $statement->fetchColumn();

        return $userId === false ? null : (int) $userId;
    }

    public function findIdByUserId(int $userId): ?int
    {
        $statement = $this->pdo->prepare('SELECT parent_id FROM parents WHERE user_id = ?');
        $statement->execute([$userId]);
        $parentId = $statement->fetchColumn();

        return $parentId === false ? null : (int) $parentId;
    }

    public function hasOrders(int $parentId): bool
    {
        $statement = $this->pdo->prepare('SELECT 1 FROM orders WHERE parent_id = ? LIMIT 1');
        $statement->execute([$parentId]);

        return (bool) $statement->fetchColumn();
    }

    public function update(int $parentId, string $fullName, string $phone): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE parents SET full_name = ?, phone = ? WHERE parent_id = ?'
        );
        $statement->execute([$fullName, $phone, $parentId]);
    }

    public function delete(int $parentId): void
    {
        $statement = $this->pdo->prepare('DELETE FROM parents WHERE parent_id = ?');
        $statement->execute([$parentId]);
    }

    public function getForAdmin(): array
    {
        $statement = $this->pdo->query(
            'SELECT p.parent_id, p.user_id, p.full_name, p.phone, u.email
             FROM parents p
             JOIN users u ON u.user_id = p.user_id
             WHERE p.full_name != "System Administrator"
             ORDER BY p.full_name'
        );

        return $statement->fetchAll();
    }
}
