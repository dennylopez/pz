<?php

declare(strict_types=1);

require_once __DIR__ . '/../classes/Player.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST');
    respond(405, ['ok' => false, 'error' => 'Método no permitido.']);
}

$action = $method === 'GET'
    ? (string) ($_GET['action'] ?? '')
    : (string) ($_POST['action'] ?? '');

if ($method === 'POST' && str_contains(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) {
    try {
        $body = json_decode((string) file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        respond(400, ['ok' => false, 'error' => 'El cuerpo JSON no es válido.']);
    }
    if (!is_array($body)) {
        respond(400, ['ok' => false, 'error' => 'El cuerpo JSON debe ser un objeto.']);
    }
    $action = (string) ($body['action'] ?? '');
}

if ($action === '') {
    respond(400, ['ok' => false, 'error' => 'Debes especificar una acción.']);
}

try {
    if (($method === 'GET' && $action === 'get_player_state')
        || ($method === 'POST' && $action === 'init_new_game')) {
        respond(200, ['ok' => true, 'data' => (new Player())->getState()]);
    }
    respond(400, ['ok' => false, 'error' => 'Acción desconocida o método incorrecto.']);
} catch (Throwable $exception) {
    error_log((string) $exception);
    respond(500, ['ok' => false, 'error' => 'Error interno del servidor.']);
}
