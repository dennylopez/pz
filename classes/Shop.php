<?php

declare(strict_types=1);

final class Shop
{
    private const CATALOG = [
        'fertilizer' => ['name' => 'Abono del Jardín', 'price' => 20, 'kind' => 'consumable'],
        'seed_snowpea' => ['name' => 'Semillas de Lanzaguisantes de Hielo', 'price' => 180, 'kind' => 'seed', 'plant' => 'snowpea'],
        'seed_repeater' => ['name' => 'Semillas de Repetidora', 'price' => 150, 'kind' => 'seed', 'plant' => 'repeater'],
        'seed_gatlingpea' => ['name' => 'Guisantralladora', 'price' => 280, 'kind' => 'seed', 'plant' => 'gatlingpea'],
        'seed_puffshroom' => ['name' => 'Setas', 'price' => 60, 'kind' => 'seed', 'plant' => 'puffshroom'],
        'seed_chomper' => ['name' => 'Planta Carnívora', 'price' => 200, 'kind' => 'seed', 'plant' => 'chomper'],
        'seed_cherrybomb' => ['name' => 'Cereza explosiva', 'price' => 180, 'kind' => 'seed', 'plant' => 'cherrybomb'],
        'seed_wallnut' => ['name' => 'Semillas de Nuez', 'price' => 140, 'kind' => 'seed', 'plant' => 'wallnut'],
        'seed_potato' => ['name' => 'Semillas de Papapum', 'price' => 100, 'kind' => 'seed', 'plant' => 'potato'],
        'seed_lilypad' => ['name' => 'Semillas de Nenúfar', 'price' => 80, 'kind' => 'seed', 'plant' => 'lilypad'],
        'seed_flowerpot' => ['name' => 'Macetas de tejado', 'price' => 80, 'kind' => 'seed', 'plant' => 'flowerpot'],
        'seed_sunshroom' => ['name' => 'Seta Solar', 'price' => 100, 'kind' => 'seed', 'plant' => 'sunshroom'],
        'seed_cabbagepult' => ['name' => 'Coltapulta', 'price' => 160, 'kind' => 'seed', 'plant' => 'cabbagepult'],
        'seed_cornpult' => ['name' => 'Maíz-pulta', 'price' => 180, 'kind' => 'seed', 'plant' => 'cornpult'],
        'seed_melonpult' => ['name' => 'Melonpulta', 'price' => 240, 'kind' => 'seed', 'plant' => 'melonpult'],
        'seed_slot' => ['name' => 'Ranura adicional de semillas', 'price' => 250, 'kind' => 'upgrade'],
    ];

    private PDO $database;

    public function __construct(PDO $database)
    {
        $this->database = $database;
    }

    public function getState(int $playerId): array
    {
        $statement = $this->database->prepare(
            'SELECT id, name, coins, wisdom_points FROM players WHERE id = :id'
        );
        $statement->execute(['id' => $playerId]);
        $player = $statement->fetch();
        $inventory = $this->database->prepare(
            'SELECT item_key, quantity FROM inventory WHERE player_id = :player_id ORDER BY item_key'
        );
        $inventory->execute(['player_id' => $playerId]);
        return [
            'coins' => (int) $player['coins'],
            'items' => self::CATALOG,
            'inventory' => $inventory->fetchAll(),
        ];
    }

    public function buy(int $playerId, string $itemKey): array
    {
        if (!isset(self::CATALOG[$itemKey])) {
            throw new InvalidArgumentException('Ese artículo no está disponible.');
        }
        $item = self::CATALOG[$itemKey];
        $this->database->beginTransaction();
        try {
            if (isset($item['plant'])) {
                $owned = $this->database->prepare(
                    'SELECT quantity FROM inventory WHERE player_id = :player_id AND item_key = :item_key'
                );
                $owned->execute(['player_id' => $playerId, 'item_key' => 'plant_' . $item['plant']]);
                if ((int) $owned->fetchColumn() > 0) {
                    throw new InvalidArgumentException('Ya tienes estas semillas desbloqueadas.');
                }
            }
            $balance = $this->database->prepare(
                'UPDATE players SET coins = coins - :price, updated_at = CURRENT_TIMESTAMP
                 WHERE id = :id AND coins >= :minimum_price'
            );
            $balance->execute([
                'price' => $item['price'],
                'minimum_price' => $item['price'],
                'id' => $playerId,
            ]);
            if ($balance->rowCount() !== 1) {
                throw new InvalidArgumentException('No tienes suficientes monedas.');
            }

            $upsert = $this->database->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
                ? 'ON DUPLICATE KEY UPDATE quantity = quantity + 1'
                : 'ON CONFLICT(player_id, item_key) DO UPDATE SET
                    quantity = inventory.quantity + 1, updated_at = CURRENT_TIMESTAMP';
            $inventory = $this->database->prepare(
                'INSERT INTO inventory (player_id, item_key, quantity)
                 VALUES (:player_id, :item_key, 1) ' . $upsert
            );
            $inventory->execute(['player_id' => $playerId, 'item_key' => $itemKey]);
            if (isset($item['plant'])) {
                $unlockUpsert = $this->database->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
                    ? 'ON DUPLICATE KEY UPDATE quantity = 1'
                    : 'ON CONFLICT(player_id, item_key) DO UPDATE SET quantity = 1';
                $unlock = $this->database->prepare(
                    'INSERT INTO inventory (player_id, item_key, quantity)
                     VALUES (:player_id, :item_key, 1) ' . $unlockUpsert
                );
                $unlock->execute(['player_id' => $playerId, 'item_key' => 'plant_' . $item['plant']]);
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
}
