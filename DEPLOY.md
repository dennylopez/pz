# Despliegue en hosting PHP

## Requisitos

- PHP 8.0 o posterior.
- Extensiones `PDO` y `pdo_sqlite` habilitadas.
- Apache con `mod_rewrite` y permiso para leer `.htaccess`.
- Escritura de PHP en la carpeta `data/`.

## Subida por FTP

1. Crea una carpeta para el juego dentro del directorio web del hosting.
2. Sube el código del proyecto y conserva los archivos `.htaccess` de la raíz,
   `config/` y `data/`.
3. No subas `data/game.sqlite`. Si la carpeta `data/` no existe, créala y dale
   permiso de escritura al usuario de PHP (normalmente `755` o `775`, según el
   hosting).
4. Abre la URL de esa carpeta. La aplicación detecta automáticamente la ruta
   base; no hay que editar rutas de XAMPP ni del hosting.
5. En el primer arranque, PHP crea `data/game.sqlite` ejecutando
   `database/schema.sql`. La base y el progreso quedan en el servidor.
6. Comprueba que `/api/status` responda correctamente y que Apache deniegue el
   acceso directo a `/data/` y `/config/`.

## Configuración opcional

Por defecto se usa SQLite en `data/game.sqlite`. El hosting debe permitir crear
archivos en `data/`. Si el proveedor requiere otra ubicación, define
`DB_SQLITE_PATH` como ruta absoluta escribible. `DB_DRIVER` admite `sqlite`;
la configuración existente también admite MySQL mediante `DB_HOST`, `DB_PORT`,
`DB_NAME`, `DB_USER` y `DB_PASSWORD`.

No habilites listados de directorio ni elimines las reglas de protección de
`config/` y `data/`.
