<?php

declare(strict_types=1);

function appConfig(): array
{
    static $config = null;
    if (is_array($config)) {
        return $config;
    }

    $projectRoot = dirname(__DIR__);
    $scriptPath = parse_url((string) ($_SERVER['SCRIPT_NAME'] ?? ''), PHP_URL_PATH) ?: '';
    $baseUrl = str_replace('\\', '/', dirname($scriptPath));
    if ($baseUrl === '.' || $baseUrl === '/') {
        $baseUrl = '';
    } else {
        $baseUrl = rtrim($baseUrl, '/');
    }

    $configuredDatabasePath = getenv('DB_SQLITE_PATH');
    if ($configuredDatabasePath === false || $configuredDatabasePath === '') {
        $databasePath = $projectRoot . DIRECTORY_SEPARATOR . 'data' . DIRECTORY_SEPARATOR . 'game.sqlite';
    } else {
        $configuredDatabasePath = (string) $configuredDatabasePath;
        $isWindowsAbsolute = strlen($configuredDatabasePath) >= 3
            && ctype_alpha($configuredDatabasePath[0])
            && $configuredDatabasePath[1] === ':'
            && ($configuredDatabasePath[2] === '\\' || $configuredDatabasePath[2] === '/');
        $isAbsolute = str_starts_with($configuredDatabasePath, '/')
            || str_starts_with($configuredDatabasePath, '\\')
            || $isWindowsAbsolute;
        $databasePath = $isAbsolute
            ? $configuredDatabasePath
            : $projectRoot . DIRECTORY_SEPARATOR
                . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $configuredDatabasePath);
    }

    $config = [
        'project_root' => $projectRoot,
        'base_url' => $baseUrl,
        'database_path' => $databasePath,
    ];

    return $config;
}
