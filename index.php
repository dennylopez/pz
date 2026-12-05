<?php

declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store');

require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/classes/Player.php';
require_once __DIR__ . '/classes/LevelManager.php';
require_once __DIR__ . '/classes/ZenGarden.php';
require_once __DIR__ . '/classes/TreeOfWisdom.php';
require_once __DIR__ . '/classes/Shop.php';

function respond(int $status, array $payload): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

$path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';
$scriptDirectory = appConfig()['base_url'];
if ($scriptDirectory !== '' && $scriptDirectory !== '/' && str_starts_with($path, $scriptDirectory)) {
    $path = substr($path, strlen($scriptDirectory));
}
$path = '/' . trim($path, '/');
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($path === '/' && $method === 'GET') {
    header('Content-Type: text/html; charset=utf-8');
    require __DIR__ . '/public/index.php';
    exit;
}

if (!str_starts_with($path, '/api/')) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo '404 - Ruta no encontrada';
    exit;
}

try {
    $body = [];
    if ($method === 'POST') {
        $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
        if (!str_contains($contentType, 'application/json')) {
            respond(415, ['ok' => false, 'error' => 'Envía los datos como JSON.']);
        }
        try {
            $body = json_decode((string) file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            respond(400, ['ok' => false, 'error' => 'El cuerpo JSON no es válido.']);
        }
        if (!is_array($body)) {
            respond(400, ['ok' => false, 'error' => 'El cuerpo JSON debe ser un objeto.']);
        }
    } elseif ($method !== 'GET') {
        header('Allow: GET, POST');
        respond(405, ['ok' => false, 'error' => 'Método no permitido.']);
    }

    $player = new Player();
    $playerId = $player->getId();
    $database = $player->getConnection();

    if ($path === '/api/status' && $method === 'GET') {
        respond(200, [
            'ok' => true,
            'phase' => 6,
            'database' => databaseConfig()['driver'],
            'player_id' => $playerId,
        ]);
    }
    if ($path === '/api/player' && $method === 'GET') {
        respond(200, ['ok' => true, 'data' => $player->getState()]);
    }
    if ($path === '/api/player' && $method === 'POST') {
        respond(200, ['ok' => true, 'data' => $player->updateProfile((string) ($body['name'] ?? ''))]);
    }

    $levels = new LevelManager($database);
    if ($path === '/api/levels' && $method === 'GET') {
        $progress = $levels->getProgress($playerId);
        $levelNumber = filter_var($_GET['level'] ?? $progress['current_level'], FILTER_VALIDATE_INT);
        if ($levelNumber === false) {
            throw new InvalidArgumentException('El nivel solicitado no es válido.');
        }
        $level = $levels->getLevel((int) $levelNumber);
        $debugLevel = ($_GET['debug'] ?? '') === '1';
        if ((int) $levelNumber > (int) $progress['current_level'] && !$debugLevel) {
            throw new InvalidArgumentException('Ese nivel todavía está bloqueado.');
        }
        respond(200, ['ok' => true, 'data' => ['level' => $level, 'progress' => $progress]]);
    }
    if ($path === '/api/levels/complete' && $method === 'POST') {
        $level = filter_var($body['level'] ?? null, FILTER_VALIDATE_INT);
        $score = filter_var($body['score'] ?? null, FILTER_VALIDATE_INT);
        if ($level === false || $score === false) {
            throw new InvalidArgumentException('Nivel y puntuación deben ser números enteros.');
        }
        respond(200, [
            'ok' => true,
            'data' => $levels->complete($playerId, (int) $level, (int) $score),
        ]);
    }
    if ($path === '/api/zen' && $method === 'GET') {
        respond(200, ['ok' => true, 'data' => (new ZenGarden($database))->getState($playerId)]);
    }
    if ($path === '/api/zen' && $method === 'POST') {
        $slot = filter_var($body['slot'] ?? null, FILTER_VALIDATE_INT);
        if ($slot === false) {
            throw new InvalidArgumentException('Indica una maceta válida.');
        }
        respond(200, [
            'ok' => true,
            'data' => (new ZenGarden($database))->interact(
                $playerId,
                (int) $slot,
                (string) ($body['action'] ?? '')
            ),
        ]);
    }
    if ($path === '/api/tree' && $method === 'GET') {
        respond(200, ['ok' => true, 'data' => (new TreeOfWisdom($database))->getState($playerId)]);
    }
    if ($path === '/api/tree' && $method === 'POST' && ($body['action'] ?? '') === 'feed') {
        respond(200, ['ok' => true, 'data' => (new TreeOfWisdom($database))->feed($playerId)]);
    }
    if ($path === '/api/shop' && $method === 'GET') {
        respond(200, ['ok' => true, 'data' => (new Shop($database))->getState($playerId)]);
    }
    if ($path === '/api/shop' && $method === 'POST') {
        respond(200, [
            'ok' => true,
            'data' => (new Shop($database))->buy($playerId, (string) ($body['item'] ?? '')),
        ]);
    }

    respond(404, ['ok' => false, 'error' => 'Endpoint no encontrado.']);
} catch (InvalidArgumentException $exception) {
    respond(422, ['ok' => false, 'error' => $exception->getMessage()]);
} catch (Throwable $exception) {
    error_log((string) $exception);
    respond(500, ['ok' => false, 'error' => 'Error interno del servidor.']);
}
