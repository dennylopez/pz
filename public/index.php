<!doctype html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#285b35">
    <title>Plantas vs. Zombis</title>
    <link rel="stylesheet" href="public/css/style.css">
    <script type="module" src="public/js/app.js"></script>
</head>
<body>
    <main class="game-shell">
        <header class="top-bar">
            <a class="brand" href="./" aria-label="Inicio"><span aria-hidden="true">🌱</span> Plantas vs. Zombis</a>
            <div class="resources" aria-live="polite">
                <span class="player-name" id="player-name">Jugador</span>
                <span class="resource"><span aria-hidden="true">☀</span><strong id="sun-count">50</strong></span>
                <span class="resource"><span aria-hidden="true">🪙</span><strong id="coin-count">0</strong></span>
            </div>
            <button class="menu-button" id="menu-button" type="button" aria-label="Menú">
                Pausar
            </button>
        </header>

        <section class="game-area" aria-label="Área de juego">
            <div class="level-strip">
                <div>
                    <strong id="level-label">Nivel 1</strong>
                    <span id="world-label">Día · Fácil</span>
                </div>
                <p class="game-status" id="game-status" role="status" aria-live="polite">Conectando con la partida...</p>
                <div class="score-box">Puntos <strong id="score-count">0</strong></div>
                <button class="next-level-button" type="button" id="next-level-button" hidden>Reintentar</button>
            </div>
            <nav class="seed-bank" id="seed-bank" aria-label="Banco de semillas"></nav>
            <div class="canvas-frame">
                <canvas
                    id="game-canvas"
                    width="800"
                    height="500"
                    aria-label="Tablero de juego con cinco carriles y nueve casillas"
                >
                    Tu navegador no admite Canvas. Actualízalo para continuar.
                </canvas>
            </div>
            <nav class="game-tools" aria-label="Sistemas del juego">
                <button type="button" data-panel="garden">🌼 Jardín Zen</button>
                <button type="button" data-panel="tree">🌳 Árbol Sabio</button>
                <button type="button" data-panel="shop">🛒 Tienda de Dave</button>
                <button type="button" id="turbo-button" aria-pressed="false">Turbo 1x</button>
                <button type="button" id="sound-button" aria-pressed="true">🔊 Sonido</button>
            </nav>
        </section>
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
