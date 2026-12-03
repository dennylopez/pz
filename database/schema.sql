PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_key TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT 'Jugador',
    suns INTEGER NOT NULL DEFAULT 50 CHECK (suns >= 0),
    coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
    wisdom_points INTEGER NOT NULL DEFAULT 0 CHECK (wisdom_points >= 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    level_id INTEGER NOT NULL CHECK (level_id BETWEEN 1 AND 400),
    world TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
    stars INTEGER NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
    best_score INTEGER NOT NULL DEFAULT 0 CHECK (best_score >= 0),
    completed_at TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(player_id, level_id),
    FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player_id INTEGER NOT NULL,
    item_key TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    acquired_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(player_id, item_key),
    FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS zen_garden (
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
);

CREATE TABLE IF NOT EXISTS tree_of_wisdom (
    player_id INTEGER PRIMARY KEY,
    height INTEGER NOT NULL DEFAULT 0 CHECK (height BETWEEN 0 AND 100),
    upgrades TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(player_id) REFERENCES players(id) ON DELETE CASCADE
);
