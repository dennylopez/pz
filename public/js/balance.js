export const BALANCE = Object.freeze({
    economy: Object.freeze({
        startingSun: 50,
        startingSunByWorld: Object.freeze([50, 50, 50, 50, 75]),
        startingSunUpgrade: 25,
        skySunValue: 25,
        skySunIntervalByWorld: Object.freeze([8, 0, 8, 8, 8]),
        firstSkySunDelay: 1,
        sunCollectionRadius: 32,
        seedCooldownMultiplier: 1,
        seedCooldownUpgradeMultiplier: 0.85,
    }),
    waves: Object.freeze({
        minimum: 3,
        maximum: 10,
        baseCount: 2,
        countGrowth: 5,
        worldCountBonus: Object.freeze([0, 0, 0, 0, 0]),
        bigWaveBonus: 0.15,
        bigWaveBonusByWorld: Object.freeze([0.35, 0.15, 0.15, 0.15, 0.15]),
        spawnInterval: 1.45,
        minimumSpawnInterval: 0.75,
        worldSpawnReduction: 0.04,
        progressSpawnReduction: 0.2,
        bigWaveSpawnMultiplier: 0.8,
        baseStartTime: 4,
        waveGap: 12,
    }),
    curve: Object.freeze({
        hpStartByWorld: Object.freeze([1, 1.03, 1.06, 1.07, 1.07]),
        hpGrowth: 0.08,
        speedStartByWorld: Object.freeze([1, 1.01, 1.02, 1.02, 1.02]),
        speedGrowth: 0.04,
        earlyLevels: 5,
    }),
    tutorial: Object.freeze({
        introduction: Object.freeze({
            lastLevel: 3,
            startingSun: 150,
            firstWaveAt: 25,
            waveGap: 20,
            waveCounts: Object.freeze([1, 1, 3]),
            spawnInterval: 3,
            skySunInterval: 6,
            basicSpeedMin: 12,
            basicSpeedMax: 14,
        }),
        earlyDay: Object.freeze({
            firstLevel: 4,
            lastLevel: 10,
            startingSun: 100,
            firstWaveAt: 20,
            waveGap: 18,
            zombieCountMultiplier: 0.33,
            armorChanceFrom: 5,
            armorChanceMax: 0.1,
            specialChanceFrom: 8,
            skySunInterval: 7,
        }),
        newWorldStart: Object.freeze({
            startingSun: 100,
            firstWaveAt: 20,
        }),
    }),
    plants: Object.freeze({
        sunflower: Object.freeze({ cost: 50, recharge: 5, health: 300, damage: 0, productionInterval: 24, productionValue: 25 }),
        sunshroom: Object.freeze({ cost: 25, recharge: 5, health: 180, damage: 0, productionInterval: 20, productionValue: 25 }),
        peashooter: Object.freeze({ cost: 100, recharge: 5, health: 300, damage: 25, attackInterval: 1.45 }),
        gatlingpea: Object.freeze({ cost: 250, recharge: 5, health: 300, damage: 25, attackInterval: 2.2 }),
        lilypad: Object.freeze({ cost: 25, recharge: 5, health: 500, damage: 0 }),
        flowerpot: Object.freeze({ cost: 25, recharge: 5, health: 700, damage: 0 }),
        wallnut: Object.freeze({ cost: 50, recharge: 5, health: 4000, damage: 0 }),
        potato: Object.freeze({ cost: 25, recharge: 5, health: 300, damage: 700, armTime: 8 }),
        snowpea: Object.freeze({ cost: 175, recharge: 5, health: 300, damage: 25, attackInterval: 1.45 }),
        puffshroom: Object.freeze({ cost: 0, recharge: 5, health: 180, damage: 25, attackInterval: 1.45 }),
        repeater: Object.freeze({ cost: 200, recharge: 5, health: 300, damage: 25, attackInterval: 1.8 }),
        cabbagepult: Object.freeze({ cost: 100, recharge: 5, health: 300, damage: 25, attackInterval: 1.45 }),
        cornpult: Object.freeze({ cost: 100, recharge: 5, health: 300, damage: 25, attackInterval: 1.45 }),
        melonpult: Object.freeze({ cost: 300, recharge: 5, health: 300, damage: 25, attackInterval: 1.45 }),
        chomper: Object.freeze({ cost: 150, recharge: 5, health: 300, damage: 10000, digestionTime: 10 }),
        cherrybomb: Object.freeze({ cost: 150, recharge: 5, health: 300, damage: 10000, fuseTime: 0.6 }),
    }),
    zombies: Object.freeze({
        basic: Object.freeze({ health: 200, speedMin: 14, speedMax: 18, damage: 20 }),
        cone: Object.freeze({ health: 500, speedMin: 14, speedMax: 18, damage: 20 }),
        bucket: Object.freeze({ health: 900, speedMin: 14, speedMax: 18, damage: 20 }),
        snorkel: Object.freeze({ health: 280, speedMin: 17, speedMax: 17, damage: 20 }),
        dolphin: Object.freeze({ health: 360, speedMin: 28, speedMax: 28, damage: 20 }),
        miner: Object.freeze({ health: 340, speedMin: 24, speedMax: 24, damage: 20 }),
        balloon: Object.freeze({ health: 260, speedMin: 19, speedMax: 19, damage: 20 }),
        gargantuar: Object.freeze({ health: 4200, speedMin: 8, speedMax: 8, damage: 90 }),
        football: Object.freeze({ health: 1400, speedMin: 20, speedMax: 20, damage: 50 }),
        catapult: Object.freeze({ health: 1100, speedMin: 12, speedMax: 12, damage: 20 }),
        pole: Object.freeze({ health: 380, speedMin: 22, speedMax: 22, damage: 24 }),
    }),
    projectileSpeed: 300,
    peaDamageUpgrade: 5,
    zombieBaseAttackInterval: 0.75,
    mowerSpeed: 470,
});

export function getWorldSpan(level) {
    if (level <= 100) {
        const start = Math.floor((level - 1) / 50) * 50 + 1;
        return { start, length: 50 };
    }
    if (level <= 200) {
        const start = Math.floor((level - 101) / 50) * 50 + 101;
        return { start, length: 50 };
    }
    if (level <= 300) return { start: 201, length: 100 };
    const start = Math.floor((level - 301) / 20) * 20 + 301;
    return { start, length: 20 };
}

export function getWorldIndex(level) {
    if (level <= 100) return Math.floor((level - 1) / 50);
    if (level <= 200) return 2 + Math.floor((level - 101) / 50);
    if (level <= 300) return 4;
    return Math.floor(((level - 301) % 100) / 20);
}

export function getLevelBalance(level) {
    const worldIndex = getWorldIndex(level);
    const { start, length } = getWorldSpan(level);
    const tutorial = BALANCE.tutorial;
    const introduction = level <= tutorial.introduction.lastLevel;
    const earlyDay = worldIndex === 0
        && level >= tutorial.earlyDay.firstLevel
        && level <= tutorial.earlyDay.lastLevel;
    const newWorldStart = level === start && level > 1;
    const levelInWorld = level - start;
    const progress = levelInWorld < BALANCE.curve.earlyLevels
        ? levelInWorld * 0.05
        : 0.2 + ((levelInWorld - 4) / (length - 5)) * 0.8;
    const startingSun = introduction
        ? tutorial.introduction.startingSun
        : earlyDay || newWorldStart
            ? (earlyDay ? tutorial.earlyDay.startingSun : tutorial.newWorldStart.startingSun)
            : BALANCE.economy.startingSunByWorld[worldIndex] ?? BALANCE.economy.startingSun;
    const firstWaveAt = introduction
        ? tutorial.introduction.firstWaveAt
        : earlyDay || newWorldStart
            ? tutorial.newWorldStart.firstWaveAt
            : BALANCE.waves.baseStartTime;
    const waveGap = introduction
        ? tutorial.introduction.waveGap
        : earlyDay ? tutorial.earlyDay.waveGap : BALANCE.waves.waveGap;
    const sunDropSeconds = introduction
        ? tutorial.introduction.skySunInterval
        : earlyDay ? tutorial.earlyDay.skySunInterval : BALANCE.economy.skySunIntervalByWorld[worldIndex];
    const waveCount = introduction
        ? tutorial.introduction.waveCounts.length
        : Math.min(
            BALANCE.waves.maximum,
            BALANCE.waves.minimum + Math.floor(progress * 5),
        );
    const waves = introduction
        ? tutorial.introduction.waveCounts.map((count, index, waveCounts) => ({
            at: firstWaveAt + index * waveGap,
            count,
            spawn_interval: tutorial.introduction.spawnInterval,
            armor_chance: 0,
            special_chance: 0,
            big: index === waveCounts.length - 1,
        }))
        : Array.from({ length: waveCount }, (_, index) => {
            const number = index + 1;
            const middleWave = Math.ceil(waveCount / 2);
            const big = number === middleWave || number === waveCount;
            const groupCount = Math.floor(index / 2);
            const baseCount = BALANCE.waves.baseCount
                + Math.floor(progress * BALANCE.waves.countGrowth)
                + BALANCE.waves.worldCountBonus[worldIndex]
                + groupCount;
            const bigWaveBonus = BALANCE.waves.bigWaveBonusByWorld[worldIndex] ?? BALANCE.waves.bigWaveBonus;
            const count = baseCount + (big ? Math.ceil(baseCount * bigWaveBonus) : 0);
            const spawnInterval = Math.max(
                BALANCE.waves.minimumSpawnInterval,
                BALANCE.waves.spawnInterval
                    - worldIndex * BALANCE.waves.worldSpawnReduction
                    - progress * BALANCE.waves.progressSpawnReduction,
            ) * (big ? BALANCE.waves.bigWaveSpawnMultiplier : 1);
            const armorChance = Math.min(
                earlyDay && level >= tutorial.earlyDay.armorChanceFrom
                    ? tutorial.earlyDay.armorChanceMax
                    : 0.65,
                0.025 + progress * 0.22 + worldIndex * 0.025 + number * 0.015,
            );
            const specialChance = earlyDay && level < tutorial.earlyDay.specialChanceFrom
                ? 0
                : Math.min(0.45, Math.max(0, progress * 0.12 + worldIndex * 0.04 + (number - 1) * 0.025));
            return {
                at: firstWaveAt + index * waveGap,
                count: earlyDay
                    ? Math.max(1, Math.ceil(count * tutorial.earlyDay.zombieCountMultiplier))
                    : count,
                spawn_interval: Math.max(BALANCE.waves.minimumSpawnInterval, spawnInterval),
                armor_chance: armorChance,
                special_chance: specialChance,
                big,
            };
        });

    return {
        worldIndex,
        progress,
        startingSun,
        zombieHpMultiplier: BALANCE.curve.hpStartByWorld[worldIndex] + progress * BALANCE.curve.hpGrowth,
        zombieSpeedMultiplier: BALANCE.curve.speedStartByWorld[worldIndex] + progress * BALANCE.curve.speedGrowth,
        basicSpeedMin: introduction ? tutorial.introduction.basicSpeedMin : null,
        basicSpeedMax: introduction ? tutorial.introduction.basicSpeedMax : null,
        sunDropSeconds,
        waves,
    };
}
