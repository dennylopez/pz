<?php

declare(strict_types=1);

final class ZenGarden
{
    private PDO $database;

    public function __construct(PDO $database)
    {
        $this->database = $database;
    }

    public function getState(int $playerId): array
    {
        $elapsed = $this->elapsedExpression();
        $statement = $this->database->prepare(
            'SELECT slot_id, plant_key, water, fertilizer, happiness, coin_accrued_at,
             ' . $elapsed . ' AS elapsed_seconds
             FROM zen_garden WHERE player_id = :player_id ORDER BY slot_id'
        );
        $statement->execute(['player_id' => $playerId]);
        $pots = $statement->fetchAll();
        foreach ($pots as &$pot) {
            $pot['passive_coins'] = $this->pendingCoins($pot);
        }
        unset($pot);
        return $pots;
    }

    public function interact(int $playerId, int $slot, string $action): array
    {
        if ($slot < 1 || $slot > 6) {
            throw new InvalidArgumentException('La maceta seleccionada no existe.');
        }
        if (!in_array($action, ['plant', 'water', 'fertilize', 'harvest'], true)) {
            throw new InvalidArgumentException('Acción del jardín no válida.');
        }

        $this->database->beginTransaction();
        try {
            $this->collectPassiveCoins($playerId);
            $find = $this->database->prepare(
                'SELECT plant_key, water, fertilizer, happiness FROM zen_garden
                 WHERE player_id = :player_id AND slot_id = :slot'
            );
            $find->execute(['player_id' => $playerId, 'slot' => $slot]);
            $pot = $find->fetch();
            if ($pot === false) {
                throw new RuntimeException('No se encontró la maceta.');
            }

            if ($action === 'plant') {
                if ($pot['plant_key'] !== null) {
                    throw new InvalidArgumentException('Esta maceta ya tiene un brote.');
                }
                $this->changeBalance($playerId, 'coins', -10);
                $this->database->prepare(
                    'UPDATE zen_garden SET plant_key = :plant, water = 0, fertilizer = 0,
                     happiness = 10, coin_accrued_at = CURRENT_TIMESTAMP,
                     updated_at = CURRENT_TIMESTAMP WHERE player_id = :player_id AND slot_id = :slot'
                )->execute(['plant' => 'sprout', 'player_id' => $playerId, 'slot' => $slot]);
            } elseif ($action === 'water') {
                $this->requirePlant($pot);
                $limit = $this->database->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? 'LEAST' : 'MIN';
                $this->database->prepare(
                    'UPDATE zen_garden SET coin_accrued_at =
                     CASE WHEN water = 0 THEN CURRENT_TIMESTAMP ELSE coin_accrued_at END,
                     water = water + 1, happiness = ' . $limit . '(100, happiness + 15),
                     updated_at = CURRENT_TIMESTAMP WHERE player_id = :player_id AND slot_id = :slot'
                )->execute(['player_id' => $playerId, 'slot' => $slot]);
            } elseif ($action === 'fertilize') {
                $this->requirePlant($pot);
                $this->consumeItem($playerId, 'fertilizer');
                $limit = $this->database->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql' ? 'LEAST' : 'MIN';
                $this->database->prepare(
                    'UPDATE zen_garden SET fertilizer = fertilizer + 1, happiness = ' . $limit . '(100, happiness + 25),
                     updated_at = CURRENT_TIMESTAMP WHERE player_id = :player_id AND slot_id = :slot'
                )->execute(['player_id' => $playerId, 'slot' => $slot]);
            } else {
                $this->requirePlant($pot);
                if ((int) $pot['happiness'] < 50) {
                    throw new InvalidArgumentException('Cuida el brote hasta que alcance 50 de felicidad.');
                }
                $this->changeBalance($playerId, 'coins', 40);
                $this->database->prepare(
                    'UPDATE zen_garden SET plant_key = NULL, water = 0, fertilizer = 0, happiness = 0,
                     coin_accrued_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                     WHERE player_id = :player_id AND slot_id = :slot'
                )->execute(['player_id' => $playerId, 'slot' => $slot]);
            }
            $this->database->commit();
        } catch (Throwable $exception) {
            if ($this->database->inTransaction()) {
                $this->database->rollBack();
            }
            throw $exception;
        }

        return $this->getState($playerId);
    }

    private function requirePlant(array $pot): void
    {
        if ($pot['plant_key'] === null) {
            throw new InvalidArgumentException('Primero planta un brote en esta maceta.');
        }
    }

    private function changeBalance(int $playerId, string $field, int $amount): void
    {
        if (!in_array($field, ['coins'], true)) {
            throw new LogicException('Campo de saldo no permitido.');
        }
        $statement = $this->database->prepare(
            "UPDATE players SET {$field} = {$field} + :amount, updated_at = CURRENT_TIMESTAMP
             WHERE id = :id AND {$field} + :minimum_amount >= 0"
        );
        $statement->execute([
            'amount' => $amount,
            'minimum_amount' => $amount,
            'id' => $playerId,
        ]);
        if ($statement->rowCount() !== 1) {
            throw new InvalidArgumentException('No tienes suficientes monedas.');
        }
    }

    private function consumeItem(int $playerId, string $item): void
    {
        $statement = $this->database->prepare(
            'UPDATE inventory SET quantity = quantity - 1, updated_at = CURRENT_TIMESTAMP
             WHERE player_id = :player_id AND item_key = :item AND quantity > 0'
        );
        $statement->execute(['player_id' => $playerId, 'item' => $item]);
        if ($statement->rowCount() !== 1) {
            throw new InvalidArgumentException('Necesitas abono. Puedes comprarlo en la tienda.');
        }
    }

    private function pendingCoins(array $pot): int
    {
        if ($pot['plant_key'] === null || (int) $pot['water'] < 1) {
            return 0;
        }
        return min(50, max(0, intdiv((int) $pot['elapsed_seconds'], 300)));
    }

    private function collectPassiveCoins(int $playerId): void
    {
        $elapsed = $this->elapsedExpression();
        $statement = $this->database->prepare(
            'SELECT slot_id, plant_key, water, coin_accrued_at,
             ' . $elapsed . ' AS elapsed_seconds
             FROM zen_garden WHERE player_id = :player_id ORDER BY slot_id'
        );
        $statement->execute(['player_id' => $playerId]);
        $update = $this->database->prepare(
            'UPDATE zen_garden SET coin_accrued_at = CURRENT_TIMESTAMP
             WHERE player_id = :player_id AND slot_id = :slot'
        );
        $coins = 0;
        foreach ($statement->fetchAll() as $pot) {
            $earned = $this->pendingCoins($pot);
            if ($earned < 1) {
                continue;
            }
            $coins += $earned;
            $update->execute(['player_id' => $playerId, 'slot' => $pot['slot_id']]);
        }
        if ($coins > 0) {
            $this->changeBalance($playerId, 'coins', $coins);
        }
    }

    private function elapsedExpression(): string
    {
        return $this->database->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
            ? 'GREATEST(0, TIMESTAMPDIFF(SECOND, coin_accrued_at, CURRENT_TIMESTAMP))'
            : "MAX(0, CAST((julianday('now') - julianday(coin_accrued_at)) * 86400 AS INTEGER))";
    }
}
