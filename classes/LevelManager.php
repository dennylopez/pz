<?php

declare(strict_types=1);

final class LevelManager
{
    private const WORLDS = ['Día', 'Noche', 'Piscina', 'Niebla', 'Tejado'];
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
        $rangeLevel = (($level - 1) % 100) + 1;
        $worldIndex = $this->worldIndexForLevel($level);
        $league = (int) floor(($level - 1) / 100) + 1;
        $hpMultiplier = $level <= 100 ? 1.0
            : ($level <= 200 ? 1.35 : ($level <= 300 ? 1.7 : 2.2));
        $speedMultiplier = $level <= 100 ? 1.0
            : ($level <= 200 ? 1.15 : ($level <= 300 ? 1.3 : 1.5));
        $sunDropSeconds = $level <= 200 ? 8 : ($level <= 300 ? 10 : 12);
        $waveCount = min($league === 4 ? 14 : 10, 3 + (int) floor(($rangeLevel - 1) / 14) + (int) floor(($level - 1) / 100));
        $waves = [];
        for ($wave = 1; $wave <= $waveCount; $wave++) {
            $waves[] = [
                'at' => 4 + ($wave - 1) * max(5, 14 - (int) floor($level / 60)),
                'count' => min($league === 4 ? 18 : 12, 2 + (int) floor($level / 45) + (int) floor(($wave - 1) / 2) + ($league === 4 ? 4 : 0)),
                'spawn_interval' => max(0.45, 1.35 - ($league - 1) * 0.18),
                'armor_chance' => min(0.75, 0.05 + $level / 650 + $wave * 0.025),
                'special_chance' => min(0.55, max(0, ($level - 35) / 500 + $wave * 0.02)),
            ];
        }

        return [
            'id' => $level,
            'difficulty' => $difficulty,
            'world' => self::WORLDS[$worldIndex],
            'world_index' => $worldIndex,
            'zombie_hp_multiplier' => $hpMultiplier,
            'zombie_speed_multiplier' => $speedMultiplier,
            'sun_drop_seconds' => $sunDropSeconds,
            'waves' => $waves,
        ];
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
