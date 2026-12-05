# Raíces del Alba

Juego original de defensa por carriles para PHP 8, SQLite, Canvas y JavaScript nativo.

## Ejecutar en XAMPP

1. Coloca el proyecto dentro de `htdocs` y habilita `mod_rewrite` y `.htaccess` en Apache.
2. Abre `http://localhost/MyStudio/shared/projects/juegos/games/PZ/` (ajusta la ruta a la carpeta donde instalaste el proyecto).
3. La aplicación crea `data/game.sqlite` desde `database/schema.sql` en el primer arranque. Apache necesita permiso de escritura en `data`.

El front controller de la raíz entrega la interfaz y la API. Las URL de API se construyen desde la ruta actual, por lo que también funciona en una subcarpeta.

## Juego

- Tablero Canvas a pantalla completa con hasta 6 carriles por 9 casillas, HUD, semillas, soles, oleadas, proyectiles y podadoras.
- Menú, mapa, selección de hasta 8 semillas, opciones, Jardín Zen, Árbol Sabio y Tienda se dibujan en Canvas.
- Plantas: Girasol, Lanzaguisantes, Nuez, Papapum y Lanzaguisantes de Hielo.
- Zombis comunes, con cono, con cubo y deportistas; niveles con dificultad y ambientaciones escaladas hasta 400.
- Progreso, récord, inventario, Jardín Zen, Árbol Sabio y compras persistidos en SQLite.
- Música original por mundo y efectos generados con Web Audio API; volumen, turbo y FPS se guardan en localStorage.
- Los sprites se preescalan al cargarse para reducir el trabajo del Canvas; pulsa **F** durante la partida para mostrar u ocultar los FPS.
- `php scripts/optimize_assets.php` guarda originales en `assets_src/` y reduce los PNG de `public/assets` a un máximo de 256 px conservando la transparencia (requiere la extensión GD).

Los endpoints principales son `api/status`, `api/player`, `api/levels`, `api/levels/complete`, `api/zen`, `api/tree` y `api/shop`.

Para subir el juego a un hosting PHP, consulta [DEPLOY.md](./DEPLOY.md).
