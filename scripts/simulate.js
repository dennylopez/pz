import { BALANCE, getLevelBalance, getWorldSpan } from "../public/js/balance.js";

const TRIALS = 500;
const STEP = 0.1;
const WORLD_STARTS = [1, 51, 101, 151, 201];
const WORLD_NAMES = ["Día", "Noche", "Piscina", "Niebla", "Tejado"];
const SUN_COLLECTION_DELAY_MIN = 1;
const SUN_COLLECTION_DELAY_MAX = 3;
const PLANT_REACTION_SECONDS = 2;
const INITIAL_SUNFLOWERS = 2;
const SIMULATION_LEVELS = [...new Set([
    ...WORLD_STARTS.flatMap((start) => Array.from({ length: 5 }, (_, offset) => start + offset)),
    10,
    301,
    321,
    341,
    361,
    381,
])].sort((a, b) => a - b);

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

function createZombie(level, wave, rows, time, random) {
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
    else if (worldIndex === 0
        && level.id >= BALANCE.tutorial.earlyDay.specialChanceFrom
        && level.id <= BALANCE.tutorial.earlyDay.lastLevel
        && roll < wave.special_chance) kind = "pole";
    else if (level.id > 10 && roll < wave.special_chance) kind = "pole";
    else if (level.id > 25 && roll < wave.special_chance + wave.armor_chance * 0.42) kind = "bucket";
    else if (roll < wave.armor_chance) kind = "cone";

    const row = Math.floor(random() * rows);
    const definition = BALANCE.zombies[kind];
    const hasBasicSpeedOverride = kind === "basic" && Number.isFinite(level.basic_speed_min);
    const speedMin = hasBasicSpeedOverride ? level.basic_speed_min : definition.speedMin;
    const speedMax = hasBasicSpeedOverride ? level.basic_speed_max : definition.speedMax;
    return {
        kind,
        row,
        x: 805,
        health: definition.health * level.zombie_hp_multiplier,
        maxHealth: definition.health * level.zombie_hp_multiplier,
        speed: (speedMin + random() * (speedMax - speedMin))
            * (hasBasicSpeedOverride ? 1 : level.zombie_speed_multiplier),
        damage: definition.damage,
        attackTimer: 0,
        seenAt: time,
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
    const level = {
        id: levelId,
        zombie_hp_multiplier: balance.zombieHpMultiplier,
        zombie_speed_multiplier: balance.zombieSpeedMultiplier,
        basic_speed_min: balance.basicSpeedMin,
        basic_speed_max: balance.basicSpeedMax,
    };
    const groundSuns = [];
    let sun = balance.startingSun;
    let time = 0;
    let nextPlantDecision = PLANT_REACTION_SECONDS;
    let nextSkySun = balance.sunDropSeconds > 0
        ? Math.max(0, balance.sunDropSeconds - BALANCE.economy.firstSkySunDelay)
        : Infinity;
    let waveIndex = 0;
    let waveSpawned = 0;
    let nextSpawn = 0;
    let lost = false;
    let iterations = 0;

    const dropSun = (value) => {
        const delay = SUN_COLLECTION_DELAY_MIN
            + random() * (SUN_COLLECTION_DELAY_MAX - SUN_COLLECTION_DELAY_MIN);
        groundSuns.push({ value, collectAt: time + delay });
    };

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

    const buildDefense = () => {
        if (time < nextPlantDecision) return;
        const sunflowerCount = plants.filter((item) => item.type === "sunflower").length;
        const desiredSunflowers = levelId <= BALANCE.tutorial.introduction.lastLevel
            ? INITIAL_SUNFLOWERS
            : 1;
        if (sunflowerCount < desiredSunflowers) {
            plant("sunflower", economyRow, sunflowerCount);
            nextPlantDecision = time + PLANT_REACTION_SECONDS;
            return;
        }
        const threatCounts = Array(rows).fill(0);
        for (const zombie of zombies) {
            if (!zombie.dead && time - zombie.seenAt >= PLANT_REACTION_SECONDS) {
                threatCounts[zombie.row] += zombie.x < 700 ? 2 : 1;
            }
        }
        const hasThreat = threatCounts.some((count) => count > 0);
        const shooterCount = (row) => plants.filter((item) => item.row === row && item.type === "peashooter").length;
        const candidates = Array.from({ length: rows }, (_, row) => row).sort((a, b) => (
            hasThreat
                ? threatCounts[b] - threatCounts[a] || a - b
                : shooterCount(a) - shooterCount(b) || a - b
        ));
        if (!hasThreat && shooterCount(candidates[0]) > 0) return;
        for (const row of candidates) {
            const shooters = plants.filter((item) => item.row === row && item.type === "peashooter");
            if (shooters.length >= 2 || (hasThreat && threatCounts[row] === 0)) continue;
            if (!hasThreat && shooters.length > 0) continue;
            const column = shooters.length === 0 ? 3 : 5;
            if (plant("peashooter", row, column)) {
                nextPlantDecision = time + PLANT_REACTION_SECONDS;
                return;
            }
        }
        nextPlantDecision = time + PLANT_REACTION_SECONDS;
    };

    while (time < 240 && iterations < 2400 && !lost) {
        iterations += 1;
        const dt = STEP;
        time += dt;
        if (time >= nextSkySun) {
            dropSun(BALANCE.economy.skySunValue);
            nextSkySun += balance.sunDropSeconds;
        }
        for (const item of plants) {
            item.age += dt;
            if (item.type === "sunflower" && item.age >= BALANCE.plants.sunflower.productionInterval) {
                item.age -= BALANCE.plants.sunflower.productionInterval;
                dropSun(BALANCE.plants.sunflower.productionValue);
            }
        }
        for (let index = groundSuns.length - 1; index >= 0; index -= 1) {
            if (time >= groundSuns[index].collectAt) {
                sun += groundSuns[index].value;
                groundSuns.splice(index, 1);
            }
        }

        const levelBalance = balance;
        const currentWave = levelBalance.waves[waveIndex];
        if (currentWave && time >= currentWave.at && waveSpawned < currentWave.count) {
            if (waveSpawned === 0 || time >= nextSpawn) {
                zombies.push(createZombie(level, currentWave, rows, time, random));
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
    for (const levelId of SIMULATION_LEVELS) {
        let wins = 0;
        let remainingSun = 0;
        const worldIndex = getLevelBalance(levelId).worldIndex;
        const rowThreats = Array(worldIndex === 2 ? 6 : 5).fill(0);
        for (let trial = 0; trial < TRIALS; trial += 1) {
            const result = simulate(levelId, levelId * 10000 + trial + 1);
            if (result.won) wins += 1;
            remainingSun += result.sun;
            result.rowThreats.forEach((value, row) => { rowThreats[row] += value; });
        }
        const dangerousRow = rowThreats.indexOf(Math.max(...rowThreats)) + 1;
        results.push({
            world: worldIndex,
            level: levelId - getWorldSpan(levelId).start + 1,
            id: levelId,
            winRate: wins / TRIALS,
            remainingSun: remainingSun / TRIALS,
            dangerousRow,
        });
    }

    console.log(`Simulación Monte Carlo · recogida con demora 1-3 s y reacción de plantado de 2 s · ${TRIALS} partidas por nivel`);
    console.log("Mundo     Nivel  ID    Victorias  Soles sobrantes  Fila peligrosa");
    for (const result of results) {
        const rate = `${(result.winRate * 100).toFixed(1)}%`;
        console.log(
            `${WORLD_NAMES[result.world].padEnd(9)} ${String(result.level).padStart(2)}     ${String(result.id).padStart(3)}   ${rate.padStart(8)}   ${result.remainingSun.toFixed(1).padStart(14)}   ${result.dangerousRow}`,
        );
    }
    const earlyLevels = results.filter((result) => result.id >= 1 && result.id <= 3);
    const levelTen = results.find((result) => result.id === 10);
    const earlyPassed = earlyLevels.length === 3 && earlyLevels.every((result) => result.winRate > 0.95);
    const levelTenPassed = levelTen?.winRate > 0.8;
    console.log(`Criterios: niveles 1-3 >95% ${earlyPassed ? "OK" : "FALLO"}; nivel 10 >80% ${levelTenPassed ? "OK" : "FALLO"}`);
    if (!earlyPassed || !levelTenPassed) process.exitCode = 1;
}

main();
