<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
    <meta name="theme-color" content="#17281d">
    <title>Raíces del Alba</title>
    <link rel="stylesheet" href="public/css/style.css?v=2">
    <script type="module" src="public/js/app.js"></script>
</head>
<body>
    <main id="game-shell" aria-label="Raíces del Alba">
        <canvas id="game-canvas" width="960" height="540" aria-label="Tablero y controles de Raíces del Alba">
            Tu navegador no admite Canvas. Actualízalo para continuar.
        </canvas>
        <p id="game-status" class="visually-hidden" role="status" aria-live="polite"></p>
    </main>
    <dialog id="panel-dialog" aria-labelledby="panel-title">
        <div class="dialog-heading">
            <h2 id="panel-title">Jardín</h2>
            <button type="button" id="dialog-close" aria-label="Cerrar">×</button>
        </div>
        <div id="panel-content"></div>
    </dialog>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>
</body>
</html>
