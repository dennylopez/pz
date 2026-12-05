<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
    <meta name="theme-color" content="#17281d">
    <title>Raíces del Alba</title>
    <link rel="stylesheet" href="public/css/style.css?v=6">
    <script type="module" src="public/js/app.js?v=6"></script>
</head>
<body>
    <main id="game-shell" aria-label="Raíces del Alba">
        <canvas id="game-canvas" width="960" height="540" aria-label="Tablero y controles de Raíces del Alba">
            Tu navegador no admite Canvas. Actualízalo para continuar.
        </canvas>
        <p id="game-status" class="visually-hidden" role="status" aria-live="polite"></p>
    </main>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>
    <p id="rotate-message" role="status">Gira el teléfono para jugar en horizontal.</p>
</body>
</html>
