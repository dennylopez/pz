<?php

declare(strict_types=1);

require_once dirname(__DIR__) . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . 'database.php';

final class Player
{
    private PDO $pdo;

    public function __construct()
    {
        $this->pdo = createDatabase();
        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_start();
        }

        if (!isset($_SESSION['player_session_key']) || !is_string($_SESSION['player_session_key'])) {
            $_SESSION['player_session_key'] = bin2hex(random_bytes(32));
        }

        $this->ensurePlayer();
    }

    private function ensurePlayer(): void
    {
        $sessionKey = (string) $_SESSION['player_session_key'];
        $statement = $this->pdo->prepare('SELECT id FROM players WHERE session_key = :session_key');
        $statement->execute(['session_key' => $sessionKey]);

        if ($statement->fetchColumn() !== false) {
            return;
        }

        $insert = $this->pdo->prepare(
            'INSERT INTO players (session_key, name, suns, coins, wisdom_points)
             VALUES (:session_key, :name, 50, 0, 0)'
        );
        $insert->execute([
            'session_key' => $sessionKey,
            'name' => 'Jugador',
        ]);
    }

    public function getId(): int
    {
        $statement = $this->pdo->prepare('SELECT id FROM players WHERE session_key = :session_key');
        $statement->execute(['session_key' => (string) $_SESSION['player_session_key']]);
        $id = $statement->fetchColumn();
        if ($id === false) {
            throw new RuntimeException('No se pudo obtener el jugador actual.');
        }
        return (int) $id;
    }

    public function getState(): array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, suns, coins, wisdom_points, created_at, updated_at
             FROM players
             WHERE id = :id'
        );
        $statement->execute(['id' => $this->getId()]);
        $player = $statement->fetch();
        if ($player === false) {
            throw new RuntimeException('El jugador no existe.');
        }

        $progress = $this->pdo->prepare(
            'SELECT level_id, world, completed, stars, best_score, completed_at, updated_at
             FROM progress
             WHERE player_id = :player_id
             ORDER BY level_id ASC'
        );
        $progress->execute(['player_id' => $this->getId()]);

        $inventory = $this->pdo->prepare(
            'SELECT item_key, quantity, acquired_at, updated_at
             FROM inventory
             WHERE player_id = :player_id
             ORDER BY item_key ASC'
        );
        $inventory->execute(['player_id' => $this->getId()]);

        return [
            'player' => $player,
            'progress' => $progress->fetchAll(),
            'inventory' => $inventory->fetchAll(),
        ];
    }

    public function updateProfile(string $name): array
    {
        $name = trim($name);
        if ($name === '' || strlen($name) > 80) {
            throw new InvalidArgumentException('El nombre debe tener entre 1 y 80 caracteres.');
        }

        $statement = $this->pdo->prepare(
            'UPDATE players
             SET name = :name,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = :id'
        );
        $statement->execute([
            'name' => $name,
            'id' => $this->getId(),
        ]);
        return $this->getState();
    }
}
