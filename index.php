<?php

declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . DIRECTORY_SEPARATOR . 'classes' . DIRECTORY_SEPARATOR . 'Player.php';

function sendJson(int $status, array $payload): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

$path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';
$scriptDirectory = str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/index.php')));
$scriptDirectory = rtrim($scriptDirectory, '/');
if ($scriptDirectory !== '' && $scriptDirectory !== '/' && str_starts_with($path, $scriptDirectory)) {
    $path = substr($path, strlen($scriptDirectory));
}
$path = '/' . trim($path, '/');
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

try {
    $player = new Player();

    if ($path === '/api/status' && $method === 'GET') {
        sendJson(200, [
            'ok' => true,
            'phase' => 1,
            'database' => databaseConfig()['driver'],
            'player_id' => $player->getId(),
        ]);
        exit;
    }

    if ($path === '/api/player' && $method === 'GET') {
        sendJson(200, [
            'ok' => true,
            'data' => $player->getState(),
        ]);
        exit;
    }

    if ($path === '/api/player' && $method === 'POST') {
        $contentType = (string) ($_SERVER['CONTENT_TYPE'] ?? '');
        if (str_contains(strtolower($contentType), 'application/json')) {
            $body = json_decode((string) file_get_contents('php://input'), true);
            $name = is_array($body) ? (string) ($body['name'] ?? '') : '';
        } else {
            $name = (string) ($_POST['name'] ?? '');
        }
        sendJson(200, [
            'ok' => true,
            'data' => $player->updateProfile($name),
        ]);
        exit;
    }

    if ($path === '/' && $method === 'GET') {
        $state = $player->getState();
        $name = htmlspecialchars((string) $state['player']['name'], ENT_QUOTES, 'UTF-8');
        $suns = (int) $state['player']['suns'];

        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><html lang="es"><head><meta charset="utf-8">';
        echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
        echo '<title>Plantas vs Zombis</title></head><body>';
        echo '<main><h1>Plantas vs Zombis</h1>';
        echo '<p>Fase 1: arquitectura PHP activa.</p>';
        echo '<p>Jugador: ' . $name . ' · Soles: ' . $suns . '</p>';
        echo '<p><a href="/api/status">Estado del sistema</a> · <a href="/api/player">Estado del jugador</a></p>';
        echo '</main></body></html>';
        exit;
    }

    if (str_starts_with($path, '/api/')) {
        sendJson(404, ['ok' => false, 'error' => 'Endpoint no encontrado']);
        exit;
    }

    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo '404 - Ruta no encontrada';
} catch (InvalidArgumentException $exception) {
    sendJson(422, ['ok' => false, 'error' => $exception->getMessage()]);
} catch (Throwable $exception) {
    sendJson(500, ['ok' => false, 'error' => 'Error interno del servidor']);
}
