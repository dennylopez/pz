<?php
declare(strict_types=1);

$assetsDirectory = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'public' . DIRECTORY_SEPARATOR . 'assets';
$sourceDirectory = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'assets_src';
$files = glob($assetsDirectory . DIRECTORY_SEPARATOR . '*.png');

if ($files === false) {
    fwrite(STDERR, "No se pudo leer el directorio de recursos.\n");
    exit(1);
}
if (!function_exists('imagecreatefrompng') || !function_exists('imagecopyresampled')) {
    fwrite(STDERR, "La extensión GD de PHP es necesaria para optimizar los PNG.\n");
    exit(1);
}
if (!is_dir($sourceDirectory) && !mkdir($sourceDirectory, 0775, true) && !is_dir($sourceDirectory)) {
    fwrite(STDERR, "No se pudo crear el directorio de copias: {$sourceDirectory}\n");
    exit(1);
}

$optimized = 0;
$backedUp = 0;
foreach ($files as $file) {
    $originalFile = $sourceDirectory . DIRECTORY_SEPARATOR . basename($file);
    if (!file_exists($originalFile)) {
        if (!copy($file, $originalFile)) {
            fwrite(STDERR, "No se pudo guardar la copia original: {$file}\n");
            exit(1);
        }
        $backedUp++;
    }

    $dimensions = getimagesize($file);
    if ($dimensions === false) {
        fwrite(STDERR, "No se pudo leer el PNG: {$file}\n");
        exit(1);
    }

    [$sourceWidth, $sourceHeight] = $dimensions;
    $scale = min(1, 256 / max($sourceWidth, $sourceHeight));
    if ($scale === 1) {
        continue;
    }

    $source = imagecreatefrompng($file);
    if ($source === false) {
        fwrite(STDERR, "No se pudo abrir el PNG: {$file}\n");
        exit(1);
    }
    $width = max(1, (int) round($sourceWidth * $scale));
    $height = max(1, (int) round($sourceHeight * $scale));
    $resized = imagecreatetruecolor($width, $height);
    if ($resized === false) {
        imagedestroy($source);
        fwrite(STDERR, "No se pudo crear el lienzo para: {$file}\n");
        exit(1);
    }

    imagealphablending($resized, false);
    imagesavealpha($resized, true);
    $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
    imagefill($resized, 0, 0, $transparent);
    if (!imagecopyresampled($resized, $source, 0, 0, 0, 0, $width, $height, $sourceWidth, $sourceHeight)) {
        imagedestroy($source);
        imagedestroy($resized);
        fwrite(STDERR, "No se pudo redimensionar: {$file}\n");
        exit(1);
    }

    $temporaryFile = tempnam($assetsDirectory, 'optimized-');
    if ($temporaryFile === false || !imagepng($resized, $temporaryFile, 9)) {
        imagedestroy($source);
        imagedestroy($resized);
        if ($temporaryFile !== false && file_exists($temporaryFile)) {
            unlink($temporaryFile);
        }
        fwrite(STDERR, "No se pudo guardar el PNG optimizado: {$file}\n");
        exit(1);
    }
    imagedestroy($source);
    imagedestroy($resized);

    if (!copy($temporaryFile, $file)) {
        unlink($temporaryFile);
        fwrite(STDERR, "No se pudo reemplazar el PNG: {$file}\n");
        exit(1);
    }
    unlink($temporaryFile);
    $optimized++;
    printf("%s: %dx%d -> %dx%d\n", basename($file), $sourceWidth, $sourceHeight, $width, $height);
}

printf("Optimización terminada: %d PNG reducidos.\n", $optimized);
printf("Copias originales guardadas: %d.\n", $backedUp);
