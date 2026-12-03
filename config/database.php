<?php

declare(strict_types=1);

function databaseConfig(): array
{
    $driver = strtolower((string) getenv('DB_DRIVER'));
    if ($driver === '') {
        $driver = 'sqlite';
    }

    if (!in_array($driver, ['sqlite', 'mysql'], true)) {
        throw new RuntimeException('DB_DRIVER debe ser sqlite o mysql.');
    }

    if ($driver === 'mysql') {
        $host = (string) (getenv('DB_HOST') ?: '127.0.0.1');
        $port = (string) (getenv('DB_PORT') ?: '3306');
        $name = (string) (getenv('DB_NAME') ?: 'pvz');
        $charset = (string) (getenv('DB_CHARSET') ?: 'utf8mb4');

        return [
            'driver' => 'mysql',
            'dsn' => "mysql:host={$host};port={$port};dbname={$name};charset={$charset}",
            'user' => (string) (getenv('DB_USER') ?: 'root'),
            'password' => (string) (getenv('DB_PASSWORD') ?: ''),
        ];
    }

    $configuredPath = getenv('DB_SQLITE_PATH');
    $databasePath = $configuredPath !== false && $configuredPath !== ''
        ? (string) $configuredPath
        : __DIR__ . '/../data/game.sqlite';

    return [
        'driver' => 'sqlite',
        'dsn' => 'sqlite:' . $databasePath,
        'database_path' => $databasePath,
        'user' => null,
        'password' => null,
    ];
}

function createDatabase(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $config = databaseConfig();
    if ($config['driver'] === 'sqlite') {
        $databaseDirectory = dirname($config['database_path']);
        if (!is_dir($databaseDirectory) && !mkdir($databaseDirectory, 0775, true) && !is_dir($databaseDirectory)) {
            throw new RuntimeException('No se pudo crear el directorio de datos.');
        }
    }

    $pdo = new PDO(
        $config['dsn'],
        $config['user'],
        $config['password'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    if ($config['driver'] === 'sqlite') {
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS players (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_key TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL DEFAULT "Jugador",
                suns INTEGER NOT NULL DEFAULT 50,
                coins INTEGER NOT NULL DEFAULT 0,
                wisdom_points INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_id INTEGER NOT NULL,
                level_id INTEGER NOT NULL,
                world TEXT NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0,
                stars INTEGER NOT NULL DEFAULT 0,
                best_score INTEGER NOT NULL DEFAULT 0,
                completed_at TEXT,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(player_id, level_id),
                FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            )'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS inventory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_id INTEGER NOT NULL,
                item_key TEXT NOT NULL,
                quantity INTEGER NOT NULL DEFAULT 0,
                acquired_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(player_id, item_key),
                FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            )'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS zen_garden (
                player_id INTEGER NOT NULL,
                slot_id INTEGER NOT NULL CHECK (slot_id BETWEEN 1 AND 6),
                plant_key TEXT,
                water INTEGER NOT NULL DEFAULT 0 CHECK (water >= 0),
                fertilizer INTEGER NOT NULL DEFAULT 0 CHECK (fertilizer >= 0),
                happiness INTEGER NOT NULL DEFAULT 0 CHECK (happiness BETWEEN 0 AND 100),
                coin_accrued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (player_id, slot_id),
                FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            )'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS tree_of_wisdom (
                player_id INTEGER PRIMARY KEY,
                height INTEGER NOT NULL DEFAULT 0 CHECK (height BETWEEN 0 AND 100),
                upgrades TEXT NOT NULL DEFAULT "[]",
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            )'
        );
        $treeDefinition = $pdo->query(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'tree_of_wisdom'"
        )->fetchColumn();
        if (is_string($treeDefinition) && preg_match('/height\s+between\s+0\s+and\s+12/i', $treeDefinition) === 1) {
            $pdo->beginTransaction();
            try {
                $pdo->exec(
                    'CREATE TABLE tree_of_wisdom_new (
                        player_id INTEGER PRIMARY KEY,
                        height INTEGER NOT NULL DEFAULT 0 CHECK (height BETWEEN 0 AND 100),
                        upgrades TEXT NOT NULL DEFAULT "[]",
                        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
                    )'
                );
                $pdo->exec(
                    'INSERT INTO tree_of_wisdom_new (player_id, height, upgrades, updated_at)
                     SELECT player_id, height, upgrades, updated_at FROM tree_of_wisdom'
                );
                $pdo->exec('DROP TABLE tree_of_wisdom');
                $pdo->exec('ALTER TABLE tree_of_wisdom_new RENAME TO tree_of_wisdom');
                $pdo->commit();
            } catch (Throwable $exception) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }
                throw $exception;
            }
        }
        $zenColumns = $pdo->query('PRAGMA table_info(zen_garden)')->fetchAll();
        if (!in_array('coin_accrued_at', array_column($zenColumns, 'name'), true)) {
            $pdo->exec('ALTER TABLE zen_garden ADD COLUMN coin_accrued_at TEXT');
            $pdo->exec('UPDATE zen_garden SET coin_accrued_at = updated_at WHERE coin_accrued_at IS NULL');
        }
    } else {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS players (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                session_key VARCHAR(64) NOT NULL,
                name VARCHAR(80) NOT NULL DEFAULT "Jugador",
                suns INT UNSIGNED NOT NULL DEFAULT 50,
                coins INT UNSIGNED NOT NULL DEFAULT 0,
                wisdom_points INT UNSIGNED NOT NULL DEFAULT 0,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY(id),
                UNIQUE KEY uq_players_session(session_key)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS progress (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                player_id BIGINT UNSIGNED NOT NULL,
                level_id INT UNSIGNED NOT NULL,
                world VARCHAR(40) NOT NULL,
                completed TINYINT(1) NOT NULL DEFAULT 0,
                stars TINYINT UNSIGNED NOT NULL DEFAULT 0,
                best_score INT UNSIGNED NOT NULL DEFAULT 0,
                completed_at DATETIME NULL,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY(id),
                UNIQUE KEY uq_progress_player_level(player_id, level_id),
                CONSTRAINT fk_progress_player FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS inventory (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                player_id BIGINT UNSIGNED NOT NULL,
                item_key VARCHAR(80) NOT NULL,
                quantity INT UNSIGNED NOT NULL DEFAULT 0,
                acquired_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY(id),
                UNIQUE KEY uq_inventory_player_item(player_id, item_key),
                CONSTRAINT fk_inventory_player FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS zen_garden (
                player_id BIGINT UNSIGNED NOT NULL,
                slot_id TINYINT UNSIGNED NOT NULL,
                plant_key VARCHAR(40) NULL,
                water INT UNSIGNED NOT NULL DEFAULT 0,
                fertilizer INT UNSIGNED NOT NULL DEFAULT 0,
                happiness TINYINT UNSIGNED NOT NULL DEFAULT 0,
                coin_accrued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY(player_id, slot_id),
                CONSTRAINT fk_garden_player FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS tree_of_wisdom (
                player_id BIGINT UNSIGNED NOT NULL,
                height INT UNSIGNED NOT NULL DEFAULT 0,
                upgrades VARCHAR(1000) NOT NULL DEFAULT "[]",
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY(player_id),
                CONSTRAINT fk_tree_player FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        if ($pdo->query("SHOW COLUMNS FROM zen_garden LIKE 'coin_accrued_at'")->fetch() === false) {
            $pdo->exec('ALTER TABLE zen_garden ADD coin_accrued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP');
        }
    }

    return $pdo;
}
