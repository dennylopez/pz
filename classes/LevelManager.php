<?php

declare(strict_types=1);

final class LevelManager
{
    private const WORLDS = ['Día', 'Noche', 'Piscina', 'Niebla', 'Tejado'];
    private const BALANCE = [
        'economy' => [
            'startingSun' => 50,
            'startingSunByWorld' => [50, 50, 50, 50, 75],
            'startingSunUpgrade' => 25,
            'skySunValue' => 25,
            'skySunIntervalByWorld' => [8, 0, 8, 8, 8],
            'firstSkySunDelay' => 1,
            'sunCollectionRadius' => 32,
            'seedCooldownMultiplier' => 1,
            'seedCooldownUpgradeMultiplier' => 0.85,
        ],
        'waves' => [
            'minimum' => 3,
            'maximum' => 10,
            'baseCount' => 2,
            'countGrowth' => 5,
            'worldCountBonus' => [0, 0, 0, 0, 0],
            'bigWaveBonus' => 0.15,
            'bigWaveBonusByWorld' => [0.35, 0.15, 0.15, 0.15, 0.15],
            'spawnInterval' => 1.45,
            'minimumSpawnInterval' => 0.75,
            'worldSpawnReduction' => 0.04,
            'progressSpawnReduction' => 0.2,
            'bigWaveSpawnMultiplier' => 0.8,
            'baseStartTime' => 4,
            'waveGap' => 12,
        ],
        'curve' => [
            'hpStartByWorld' => [1, 1.03, 1.06, 1.07, 1.07],
            'hpGrowth' => 0.08,
            'speedStartByWorld' => [1, 1.01, 1.02, 1.02, 1.02],
            'speedGrowth' => 0.04,
            'earlyLevels' => 5,
        ],
        'tutorial' => [
            'introduction' => [
                'lastLevel' => 3,
                'startingSun' => 150,
                'firstWaveAt' => 25,
                'waveGap' => 20,
                'waveCounts' => [1, 1, 3],
                'spawnInterval' => 3,
                'skySunInterval' => 6,
                'basicSpeedMin' => 12,
                'basicSpeedMax' => 14,
            ],
            'earlyDay' => [
                'firstLevel' => 4,
                'lastLevel' => 10,
                'startingSun' => 100,
                'firstWaveAt' => 20,
                'waveGap' => 18,
                'zombieCountMultiplier' => 0.33,
                'armorChanceFrom' => 5,
                'armorChanceMax' => 0.1,
                'specialChanceFrom' => 8,
                'skySunInterval' => 7,
            ],
            'newWorldStart' => [
                'startingSun' => 100,
                'firstWaveAt' => 20,
            ],
        ],
        'plants' => [
            'sunflower' => ['cost' => 50, 'recharge' => 5, 'health' => 300, 'damage' => 0, 'productionInterval' => 24, 'productionValue' => 25],
            'sunshroom' => ['cost' => 25, 'recharge' => 5, 'health' => 180, 'damage' => 0, 'productionInterval' => 20, 'productionValue' => 25],
            'peashooter' => ['cost' => 100, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 1.45],
            'gatlingpea' => ['cost' => 250, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 2.2],
            'lilypad' => ['cost' => 25, 'recharge' => 5, 'health' => 500, 'damage' => 0],
            'flowerpot' => ['cost' => 25, 'recharge' => 5, 'health' => 700, 'damage' => 0],
            'wallnut' => ['cost' => 50, 'recharge' => 5, 'health' => 4000, 'damage' => 0],
            'potato' => ['cost' => 25, 'recharge' => 5, 'health' => 300, 'damage' => 700, 'armTime' => 8],
            'snowpea' => ['cost' => 175, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 1.45],
            'puffshroom' => ['cost' => 0, 'recharge' => 5, 'health' => 180, 'damage' => 25, 'attackInterval' => 1.45],
            'repeater' => ['cost' => 200, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 1.8],
            'cabbagepult' => ['cost' => 100, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 1.45],
            'cornpult' => ['cost' => 100, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 1.45],
            'melonpult' => ['cost' => 300, 'recharge' => 5, 'health' => 300, 'damage' => 25, 'attackInterval' => 1.45],
            'chomper' => ['cost' => 150, 'recharge' => 5, 'health' => 300, 'damage' => 10000, 'digestionTime' => 10],
            'cherrybomb' => ['cost' => 150, 'recharge' => 5, 'health' => 300, 'damage' => 10000, 'fuseTime' => 0.6],
        ],
        'zombies' => [
            'basic' => ['health' => 200, 'speedMin' => 14, 'speedMax' => 18, 'damage' => 20],
            'cone' => ['health' => 500, 'speedMin' => 14, 'speedMax' => 18, 'damage' => 20],
            'bucket' => ['health' => 900, 'speedMin' => 14, 'speedMax' => 18, 'damage' => 20],
            'snorkel' => ['health' => 280, 'speedMin' => 17, 'speedMax' => 17, 'damage' => 20],
            'dolphin' => ['health' => 360, 'speedMin' => 28, 'speedMax' => 28, 'damage' => 20],
            'miner' => ['health' => 340, 'speedMin' => 24, 'speedMax' => 24, 'damage' => 20],
            'balloon' => ['health' => 260, 'speedMin' => 19, 'speedMax' => 19, 'damage' => 20],
            'gargantuar' => ['health' => 4200, 'speedMin' => 8, 'speedMax' => 8, 'damage' => 90],
            'football' => ['health' => 1400, 'speedMin' => 20, 'speedMax' => 20, 'damage' => 50],
            'catapult' => ['health' => 1100, 'speedMin' => 12, 'speedMax' => 12, 'damage' => 20],
            'pole' => ['health' => 380, 'speedMin' => 22, 'speedMax' => 22, 'damage' => 24],
        ],
        'projectileSpeed' => 300,
        'peaDamageUpgrade' => 5,
        'zombieBaseAttackInterval' => 0.75,
        'mowerSpeed' => 470,
    ];

    private PDO $database;

    public function __construct(PDO $database)
    {
        $this->database = $database;
    }

    public function getProgress(int $playerId): array
    {
        $statement = $this->database->prepare(
            'SELECT level_id, world, completed, stars, best_score
             FROM progress WHERE player_id = :player_id ORDER BY level_id'
        );
        $statement->execute(['player_id' => $playerId]);
        $levels = $statement->fetchAll();
        $highestCompleted = 0;
        foreach ($levels as $level) {
            if ((int) $level['completed'] === 1) {
                $highestCompleted = max($highestCompleted, (int) $level['level_id']);
            }
        }

        return [
            'current_level' => min(400, $highestCompleted + 1),
            'highest_completed' => $highestCompleted,
            'campaign_complete' => $highestCompleted >= 400,
            'record' => $this->getRecord($levels),
            'unlocked_worlds' => $this->getUnlockedWorlds($highestCompleted),
            'completed_levels' => $levels,
            'total_levels' => 400,
        ];
    }

    public function getLevel(int $level): array
    {
        if ($level < 1 || $level > 400) {
            throw new InvalidArgumentException('El nivel debe estar entre 1 y 400.');
        }

        $difficulty = $level <= 100 ? 'Fácil'
            : ($level <= 200 ? 'Medio' : ($level <= 300 ? 'Difícil' : 'Profesional'));
        $worldIndex = $this->worldIndexForLevel($level);
        $balance = self::BALANCE;
        $worldSpan = $this->worldSpanForLevel($level);
        $tutorial = $balance['tutorial'];
        $introduction = $level <= $tutorial['introduction']['lastLevel'];
        $earlyDay = $worldIndex === 0
            && $level >= $tutorial['earlyDay']['firstLevel']
            && $level <= $tutorial['earlyDay']['lastLevel'];
        $newWorldStart = $level === $worldSpan['start'] && $level > 1;
        $levelInWorld = $level - $worldSpan['start'];
        $progress = $levelInWorld < $balance['curve']['earlyLevels']
            ? $levelInWorld * 0.05
            : 0.2 + (($levelInWorld - 4) / ($worldSpan['length'] - 5)) * 0.8;
        $hpMultiplier = $balance['curve']['hpStartByWorld'][$worldIndex] + $progress * $balance['curve']['hpGrowth'];
        $speedMultiplier = $balance['curve']['speedStartByWorld'][$worldIndex] + $progress * $balance['curve']['speedGrowth'];
        $startingSun = $introduction
            ? $tutorial['introduction']['startingSun']
            : ($earlyDay || $newWorldStart
                ? ($earlyDay ? $tutorial['earlyDay']['startingSun'] : $tutorial['newWorldStart']['startingSun'])
                : ($balance['economy']['startingSunByWorld'][$worldIndex] ?? $balance['economy']['startingSun']));
        $firstWaveAt = $introduction
            ? $tutorial['introduction']['firstWaveAt']
            : (($earlyDay || $newWorldStart)
                ? $tutorial['newWorldStart']['firstWaveAt']
                : $balance['waves']['baseStartTime']);
        $waveGap = $introduction
            ? $tutorial['introduction']['waveGap']
            : ($earlyDay ? $tutorial['earlyDay']['waveGap'] : $balance['waves']['waveGap']);
        $sunDropSeconds = $introduction
            ? $tutorial['introduction']['skySunInterval']
            : ($earlyDay
                ? $tutorial['earlyDay']['skySunInterval']
                : $balance['economy']['skySunIntervalByWorld'][$worldIndex]);
        $waves = [];
        if ($introduction) {
            foreach ($tutorial['introduction']['waveCounts'] as $index => $count) {
                $waves[] = [
                    'at' => $firstWaveAt + $index * $waveGap,
                    'count' => $count,
                    'spawn_interval' => $tutorial['introduction']['spawnInterval'],
                    'armor_chance' => 0,
                    'special_chance' => 0,
                    'big' => $index === count($tutorial['introduction']['waveCounts']) - 1,
                ];
            }
        } else {
            $waveCount = min(
                $balance['waves']['maximum'],
                $balance['waves']['minimum'] + (int) floor($progress * 5)
            );
            for ($wave = 1; $wave <= $waveCount; $wave++) {
                $bigWave = $wave === (int) ceil($waveCount / 2) || $wave === $waveCount;
                $baseCount = $balance['waves']['baseCount']
                    + (int) floor($progress * $balance['waves']['countGrowth'])
                    + $balance['waves']['worldCountBonus'][$worldIndex]
                    + (int) floor(($wave - 1) / 2);
                $bigWaveBonus = $balance['waves']['bigWaveBonusByWorld'][$worldIndex]
                    ?? $balance['waves']['bigWaveBonus'];
                $count = $baseCount + ($bigWave ? (int) ceil($baseCount * $bigWaveBonus) : 0);
                $spawnInterval = max(
                    $balance['waves']['minimumSpawnInterval'],
                    $balance['waves']['spawnInterval']
                        - $worldIndex * $balance['waves']['worldSpawnReduction']
                        - $progress * $balance['waves']['progressSpawnReduction']
                ) * ($bigWave ? $balance['waves']['bigWaveSpawnMultiplier'] : 1);
                $armorChance = min(
                    $earlyDay && $level >= $tutorial['earlyDay']['armorChanceFrom']
                        ? $tutorial['earlyDay']['armorChanceMax']
                        : 0.65,
                    0.025 + $progress * 0.22 + $worldIndex * 0.025 + $wave * 0.015
                );
                $specialChance = $earlyDay && $level < $tutorial['earlyDay']['specialChanceFrom']
                    ? 0
                    : min(0.45, max(0, $progress * 0.12 + $worldIndex * 0.04 + ($wave - 1) * 0.025));
                $waves[] = [
                    'at' => $firstWaveAt + ($wave - 1) * $waveGap,
                    'count' => $earlyDay
                        ? max(1, (int) ceil($count * $tutorial['earlyDay']['zombieCountMultiplier']))
                        : $count,
                    'spawn_interval' => max($balance['waves']['minimumSpawnInterval'], $spawnInterval),
                    'armor_chance' => $armorChance,
                    'special_chance' => $specialChance,
                    'big' => $bigWave,
                ];
            }
        }

        return [
            'id' => $level,
            'difficulty' => $difficulty,
            'world' => self::WORLDS[$worldIndex],
            'world_index' => $worldIndex,
            'starting_sun' => $startingSun,
            'zombie_hp_multiplier' => $hpMultiplier,
            'zombie_speed_multiplier' => $speedMultiplier,
            'basic_speed_min' => $introduction ? $tutorial['introduction']['basicSpeedMin'] : null,
            'basic_speed_max' => $introduction ? $tutorial['introduction']['basicSpeedMax'] : null,
            'sun_drop_seconds' => $sunDropSeconds,
            'waves' => $waves,
        ];
    }

    public static function getBalance(): array
    {
        return self::BALANCE;
    }

    private function worldSpanForLevel(int $level): array
    {
        if ($level <= 100) {
            return ['start' => (int) floor(($level - 1) / 50) * 50 + 1, 'length' => 50];
        }
        if ($level <= 200) {
            return ['start' => (int) floor(($level - 101) / 50) * 50 + 101, 'length' => 50];
        }
        if ($level <= 300) {
            return ['start' => 201, 'length' => 100];
        }
        return ['start' => (int) floor(($level - 301) / 20) * 20 + 301, 'length' => 20];
    }

    public function complete(int $playerId, int $level, int $score): array
    {
        if ($score < 0 || $score > 100000000) {
            throw new InvalidArgumentException('La puntuación no es válida.');
        }

        $this->database->beginTransaction();
        try {
            $progress = $this->getProgress($playerId);
            if ($level !== (int) $progress['current_level'] || $level > 400 || (int) $progress['highest_completed'] >= 400) {
                throw new InvalidArgumentException('Solo puedes completar tu nivel actual.');
            }

            $world = (string) $this->getLevel($level)['world'];
            $upsert = $this->database->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'
                ? 'ON DUPLICATE KEY UPDATE completed = 1, stars = GREATEST(stars, VALUES(stars)),
                    best_score = GREATEST(best_score, VALUES(best_score)), completed_at = CURRENT_TIMESTAMP'
                : 'ON CONFLICT(player_id, level_id) DO UPDATE SET
                    completed = 1,
                    stars = MAX(progress.stars, excluded.stars),
                    best_score = MAX(progress.best_score, excluded.best_score),
                    completed_at = CURRENT_TIMESTAMP,
                    updated_at = CURRENT_TIMESTAMP';
            $statement = $this->database->prepare(
                'INSERT INTO progress (player_id, level_id, world, completed, stars, best_score, completed_at, updated_at)
                 VALUES (:player_id, :level_id, :world, 1, :stars, :score, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                 ' . $upsert
            );
            $statement->execute([
                'player_id' => $playerId,
                'level_id' => $level,
                'world' => $world,
                'stars' => $score >= 1200 ? 3 : ($score >= 600 ? 2 : 1),
                'score' => $score,
            ]);
            $reward = 25 + min(100, (int) floor($level / 4));
            $rewardStatement = $this->database->prepare(
                'UPDATE players SET coins = coins + :reward, updated_at = CURRENT_TIMESTAMP WHERE id = :id'
            );
            $rewardStatement->execute(['reward' => $reward, 'id' => $playerId]);
            $progress = $this->getProgress($playerId);
            $this->database->commit();
        } catch (Throwable $exception) {
            if ($this->database->inTransaction()) {
                $this->database->rollBack();
            }
            throw $exception;
        }

        return [
            'progress' => $progress,
            'coins_earned' => $reward,
            'next_level' => min(400, $level + 1),
        ];
    }

    private function getRecord(array $levels): int
    {
        $record = 0;
        foreach ($levels as $level) {
            $record = max($record, (int) $level['best_score']);
        }
        return $record;
    }

    private function getUnlockedWorlds(int $highestCompleted): array
    {
        $worldIndexes = [];
        for ($level = 1; $level <= min(400, $highestCompleted + 1); $level++) {
            $worldIndexes[$this->worldIndexForLevel($level)] = true;
        }
        return array_map(
            static fn (int $index): string => self::WORLDS[$index],
            array_keys($worldIndexes)
        );
    }

    private function worldIndexForLevel(int $level): int
    {
        if ($level <= 100) {
            return (int) floor(($level - 1) / 50);
        }
        if ($level <= 200) {
            return 2 + (int) floor(($level - 101) / 50);
        }
        if ($level <= 300) {
            return 4;
        }
        return (int) floor((($level - 301) % 100) / 20);
    }
}
