import { BALANCE, getLevelBalance } from "../public/js/balance.js";

const TRIALS = 500;
const STEP = 0.1;
const WORLD_STARTS = [1, 51, 101, 151, 201];
const WORLD_NAMES = ["Día", "Noche", "Piscina", "Niebla", "Tejado"];

function randomGenerator(seed) {
    let value = seed >>> 0;
    return () => {
        value += 0x6d2b79f5;
        let next = value;
        next = Math.imul(next ^ (next >>> 15), next | 1);
        next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
        return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };
}

function createZombie(level, wave, row, random) {
    const worldIndex = getLevelBalance(level.id).worldIndex;
    const roll = random();
    let kind = "basic";
    if (level.id >= 301 && roll < wave.special_chance * 0.4) kind = "gargantuar";
    else if (level.id >= 201 && roll < wave.special_chance * 0.9) {
        kind = roll < wave.special_chance * 0.4 ? "miner"
            : roll < wave.special_chance * 0.7 ? "balloon" : "catapult";
    } else if (level.id >= 101 && level.id <= 200 && roll < wave.special_chance * 0.25) kind = "football";
    else if (worldIndex === 2 && roll < wave.special_chance * 0.5) kind = "snorkel";
    else if (worldIndex === 2 && roll < wave.special_chance) kind = "dolphin";
    else if (level.id > 10 && roll < wave.special_chance) kind = "pole";
    else if (level.id > 25 && roll < wave.special_chance + wave.armor_chance * 0.42) kind = "bucket";
    else if (roll < wave.armor_chance) kind = "cone";

    const definition = BALANCE.zombies[kind];
    return {
        kind,
        row,
        x: 805,
        health: definition.health * level.zombie_hp_multiplier,
        maxHealth: definition.health * level.zombie_hp_multiplier,
        speed: (definition.speedMin + random() * (definition.speedMax - definition.speedMin))
            * level.zombie_speed_multiplier,
        damage: definition.damage,
        attackTimer: 0,
        dead: false,
    };
}

function simulate(levelId, seed) {
    const balance = getLevelBalance(levelId);
    const random = randomGenerator(seed);
    const rows = balance.worldIndex === 2 ? 6 : 5;
    const supportedRows = balance.worldIndex === 2 ? new Set([2, 3])
        : balance.worldIndex === 4 ? new Set([0, 1, 2, 3, 4]) : new Set();
    const surfaces = new Set();
    const plants = [];
    const zombies = [];
    const peas = [];
    const mowerUsed = Array(rows).fill(false);
    const mowerActive = Array(rows).fill(false);
    const mowerX = Array(rows).fill(155);
    const rowThreats = Array(rows).fill(0);
    let sun = BALANCE.economy.startingSunByWorld[balance.worldIndex] ?? BALANCE.economy.startingSun;
    let time = 0;
    let nextSkySun = balance.sunDropSeconds > 0
        ? Math.max(0, balance.sunDropSeconds - BALANCE.economy.firstSkySunDelay)
        : Infinity;
    let waveIndex = 0;
    let waveSpawned = 0;
    let nextSpawn = 0;
    let lost = false;
    let iterations = 0;

    const plant = (type, row, column) => {
        const definition = BALANCE.plants[type];
        const needsSurface = supportedRows.has(row);
        const position = `${row}:${column}`;
        const surfaceType = balance.worldIndex === 4 ? "flowerpot" : "lilypad";
        const surfaceCost = needsSurface && !surfaces.has(position) ? BALANCE.plants[surfaceType].cost : 0;
        if (sun < definition.cost + surfaceCost) return false;
        if (needsSurface && !surfaces.has(position)) {
            sun -= surfaceCost;
            surfaces.add(position);
        }
        sun -= definition.cost;
        plants.push({
            type,
            row,
            column,
            x: 185 + (column + 0.5) * (600 / 9),
            health: definition.health,
            cooldown: 0,
            age: 0,
        });
        return true;
    };

    const validRows = Array.from({ length: rows }, (_, row) => row)
        .filter((row) => !supportedRows.has(row));
    const economyRow = validRows[0] ?? 0;
    plant("sunflower", economyRow, 0);

    const buildDefense = () => {
        if (!plants.some((item) => item.type === "sunflower")) {
            const economyRow = validRows[0] ?? 0;
            if (plant("sunflower", economyRow, 0)) return;
        }
        const threatCounts = Array(rows).fill(0);
        for (const zombie of zombies) {
            if (!zombie.dead) threatCounts[zombie.row] += zombie.x < 700 ? 2 : 1;
        }
        const candidates = Array.from({ length: rows }, (_, row) => row)
            .sort((a, b) => threatCounts[b] - threatCounts[a] || a - b);
        for (const row of candidates) {
            const shooters = plants.filter((item) => item.row === row && item.type === "peashooter");
            if (shooters.length >= 2 || threatCounts[row] === 0) continue;
            const column = shooters.length === 0 ? 3 : 5;
            const cost = BALANCE.plants.peashooter.cost
                + (supportedRows.has(row) && !surfaces.has(`${row}:${column}`)
                    ? BALANCE.plants[balance.worldIndex === 4 ? "flowerpot" : "lilypad"].cost
                    : 0);
            if (sun >= cost) plant("peashooter", row, column);
        }
    };

    while (time < 240 && iterations < 2400 && !lost) {
        iterations += 1;
        const dt = STEP;
        time += dt;
        if (time >= nextSkySun) {
            sun += BALANCE.economy.skySunValue;
            nextSkySun += balance.sunDropSeconds;
        }
        for (const item of plants) {
            item.age += dt;
            if (item.type === "sunflower" && item.age >= BALANCE.plants.sunflower.productionInterval) {
                item.age -= BALANCE.plants.sunflower.productionInterval;
                sun += BALANCE.plants.sunflower.productionValue;
            }
        }

        const levelBalance = balance;
        const currentWave = levelBalance.waves[waveIndex];
        if (currentWave && time >= currentWave.at && waveSpawned < currentWave.count) {
            if (waveSpawned === 0 || time >= nextSpawn) {
                const row = Math.floor(random() * rows);
                zombies.push(createZombie({
                    id: levelId,
                    zombie_hp_multiplier: levelBalance.zombieHpMultiplier,
                    zombie_speed_multiplier: levelBalance.zombieSpeedMultiplier,
                }, currentWave, row, random));
                waveSpawned += 1;
                nextSpawn = time + currentWave.spawn_interval;
                if (waveSpawned >= currentWave.count) {
                    waveIndex += 1;
                    waveSpawned = 0;
                }
            }
        }

        buildDefense();

        for (const shooter of plants) {
            if (shooter.type !== "peashooter") continue;
            const definition = BALANCE.plants.peashooter;
            const target = zombies.find((zombie) => !zombie.dead && zombie.row === shooter.row && zombie.x >= shooter.x);
            if (!target) {
                shooter.cooldown = 0;
                continue;
            }
            shooter.cooldown += dt;
            if (shooter.cooldown >= definition.attackInterval) {
                shooter.cooldown = 0;
                peas.push({ row: shooter.row, x: shooter.x + 22, damage: definition.damage });
            }
        }

        for (const pea of peas) {
            pea.x += BALANCE.projectileSpeed * dt;
            const target = zombies.find((zombie) => !zombie.dead && zombie.row === pea.row && Math.abs(zombie.x - pea.x) < 19);
            if (target) {
                target.health -= pea.damage;
                target.dead = target.health <= 0;
                pea.dead = true;
            }
            if (pea.x > 960) pea.dead = true;
        }
        for (let index = peas.length - 1; index >= 0; index -= 1) {
            if (peas[index].dead) peas.splice(index, 1);
        }

        for (const zombie of zombies) {
            if (zombie.dead) continue;
            const target = plants.find((item) => item.row === zombie.row && Math.abs(item.x - zombie.x) < 25);
            if (target) {
                zombie.attackTimer += dt;
                if (zombie.attackTimer >= BALANCE.zombieBaseAttackInterval) {
                    target.health -= zombie.damage;
                    zombie.attackTimer = 0;
                    if (target.health <= 0) plants.splice(plants.indexOf(target), 1);
                }
                continue;
            }
            zombie.x -= zombie.speed * dt;
            if (zombie.x < 335) rowThreats[zombie.row] += dt;
        }

        for (let row = 0; row < rows; row += 1) {
            if (!mowerUsed[row] && zombies.some((zombie) => !zombie.dead && zombie.row === row && zombie.x < 185)) {
                mowerUsed[row] = true;
                mowerActive[row] = true;
            }
            if (!mowerActive[row]) continue;
            mowerX[row] += BALANCE.mowerSpeed * dt;
            for (const zombie of zombies) {
                if (!zombie.dead && zombie.row === row && Math.abs(zombie.x - mowerX[row]) < 34) zombie.dead = true;
            }
            if (mowerX[row] > 825) mowerActive[row] = false;
        }

        for (const zombie of zombies) {
            if (!zombie.dead && zombie.x < 185 && mowerUsed[zombie.row] && !mowerActive[zombie.row]) lost = true;
        }
        for (let index = zombies.length - 1; index >= 0; index -= 1) {
            if (zombies[index].dead) zombies.splice(index, 1);
        }
        if (lost) break;
        if (waveIndex >= levelBalance.waves.length && zombies.length === 0) break;
    }

    return {
        won: !lost && waveIndex >= balance.waves.length && zombies.length === 0,
        sun,
        rowThreats,
    };
}

function main() {
    const results = [];
    for (let worldIndex = 0; worldIndex < WORLD_STARTS.length; worldIndex += 1) {
        for (let offset = 0; offset < 5; offset += 1) {
            const level = WORLD_STARTS[worldIndex] + offset;
            let wins = 0;
            let remainingSun = 0;
            const rowThreats = Array(level >= 101 && level <= 150 ? 6 : 5).fill(0);
            for (let trial = 0; trial < TRIALS; trial += 1) {
                const result = simulate(level, level * 10000 + trial + 1);
                if (result.won) wins += 1;
                remainingSun += result.sun;
                result.rowThreats.forEach((value, row) => { rowThreats[row] += value; });
            }
            const dangerousRow = rowThreats.indexOf(Math.max(...rowThreats)) + 1;
            results.push({
                world: worldIndex,
                level: offset + 1,
                id: level,
                winRate: wins / TRIALS,
                remainingSun: remainingSun / TRIALS,
                dangerousRow,
            });
        }
    }

    console.log(`Simulación Monte Carlo · estrategia básica · ${TRIALS} partidas por nivel`);
    console.log("Mundo     Nivel  ID    Victorias  Soles sobrantes  Fila peligrosa");
    for (const result of results) {
        const rate = `${(result.winRate * 100).toFixed(1)}%`;
        console.log(
            `${WORLD_NAMES[result.world].padEnd(9)} ${String(result.level).padStart(2)}     ${String(result.id).padStart(3)}   ${rate.padStart(8)}   ${result.remainingSun.toFixed(1).padStart(14)}   ${result.dangerousRow}`,
        );
    }
    const earlyLevels = results.filter((result) => result.world === 0 && result.level <= 3);
    const worldEnds = results.filter((result) => result.level === 5);
    const earlyPassed = earlyLevels.every((result) => result.winRate > 0.95);
    const endsPassed = worldEnds.every((result) => result.winRate >= 0.5 && result.winRate <= 0.7);
    console.log(`Criterios: niveles 1-1 a 1-3 >95% ${earlyPassed ? "OK" : "FALLO"}; nivel 5 de cada mundo 50-70% ${endsPassed ? "OK" : "FALLO"}`);
    if (!earlyPassed || !endsPassed) process.exitCode = 1;
}

main();
