<?php

declare(strict_types=1);

final class TreeOfWisdom
{
    private const UPGRADE_HEIGHTS = [1, 3, 5, 8, 12];
    private const UPGRADE_NAMES = [
        'pea_damage' => 'Guisantes +10% de daño',
        'wallnut_health' => 'Nueces +20% de resistencia',
        'sun_bonus' => 'Soles extra del Jardín Zen',
        'slow_bonus' => 'Ralentización mejorada',
        'starting_sun' => 'Comienzas con 25 soles extra',
    ];

    private PDO $database;

    public function __construct(PDO $database)
    {
        $this->database = $database;
    }

    public function getState(int $playerId): array
    {
        $statement = $this->database->prepare(
            'SELECT height, upgrades FROM tree_of_wisdom WHERE player_id = :player_id'
        );
        $statement->execute(['player_id' => $playerId]);
        $tree = $statement->fetch();
        if ($tree === false) {
            throw new RuntimeException('No se encontró el Árbol Sabio.');
        }
        $height = (int) $tree['height'];
        $fertilizer = $this->database->prepare(
            'SELECT quantity FROM inventory WHERE player_id = :player_id AND item_key = :item_key'
        );
        $fertilizer->execute(['player_id' => $playerId, 'item_key' => 'fertilizer']);
        $unlocked = [];
        foreach (self::UPGRADE_HEIGHTS as $index => $threshold) {
            if ($height >= $threshold) {
                $unlocked[] = array_keys(self::UPGRADE_NAMES)[$index];
            }
        }
        return [
            'height' => $height,
            'upgrades' => $unlocked,
            'fertilizer_available' => (int) ($fertilizer->fetchColumn() ?: 0),
            'next_upgrade_at' => self::UPGRADE_HEIGHTS[count($unlocked)] ?? null,
            'upgrade_names' => self::UPGRADE_NAMES,
        ];
    }

    public function feed(int $playerId): array
    {
        $this->database->beginTransaction();
        try {
            $fertilizer = $this->database->prepare(
                'UPDATE inventory SET quantity = quantity - 1, updated_at = CURRENT_TIMESTAMP
                 WHERE player_id = :id AND item_key = :item_key AND quantity > 0'
            );
            $fertilizer->execute(['id' => $playerId, 'item_key' => 'fertilizer']);
            if ($fertilizer->rowCount() !== 1) {
                throw new InvalidArgumentException('Compra abono en la tienda para alimentar al Árbol Sabio.');
            }

            $balance = $this->database->prepare(
                'UPDATE players SET wisdom_points = wisdom_points + 1,
                 updated_at = CURRENT_TIMESTAMP WHERE id = :id'
            );
            $balance->execute(['id' => $playerId]);

            $tree = $this->database->prepare(
                'UPDATE tree_of_wisdom SET height = height + 1, updated_at = CURRENT_TIMESTAMP
                 WHERE player_id = :id AND height < 12'
            );
            $tree->execute(['id' => $playerId]);
            if ($tree->rowCount() !== 1) {
                throw new InvalidArgumentException('El Árbol Sabio ya alcanzó su máximo crecimiento.');
            }
            $state = $this->getState($playerId);
            $save = $this->database->prepare(
                'UPDATE tree_of_wisdom SET upgrades = :upgrades, updated_at = CURRENT_TIMESTAMP
                 WHERE player_id = :id'
            );
            $save->execute([
                'upgrades' => json_encode($state['upgrades'], JSON_THROW_ON_ERROR),
                'id' => $playerId,
            ]);
            $this->database->commit();
        } catch (Throwable $exception) {
            if ($this->database->inTransaction()) {
                $this->database->rollBack();
            }
            throw $exception;
        }
        return $this->getState($playerId);
    }
}
