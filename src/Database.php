<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

final class Database
{
    public static function getConnection(): PDO
    {
        return createDatabase();
    }
}
