<?php
declare(strict_types=1);

final class UserModel
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function findByEmail(string $email): ?array
    {
        $statement = $this->pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
        $statement->execute([$email]);
        $user = $statement->fetch();

        return $user ?: null;
    }

    public function create(string $username, string $email, string $passwordHash, string $role): int
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)'
        );
        $statement->execute([$username, $email, $passwordHash, $role]);

        return (int) $this->pdo->lastInsertId();
    }

    public function updateEmail(int $userId, string $email): void
    {
        $statement = $this->pdo->prepare('UPDATE users SET email = ? WHERE user_id = ?');
        $statement->execute([$email, $userId]);
    }

    public function delete(int $userId): void
    {
        $statement = $this->pdo->prepare('DELETE FROM users WHERE user_id = ?');
        $statement->execute([$userId]);
    }
}
