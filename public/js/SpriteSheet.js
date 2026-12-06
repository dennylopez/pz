export class SpriteSheet {
    constructor() {
        this.manifest = {};
        this.images = new Map();
    }

    async load() {
        const manifestUrl = new URL("../assets/frames/manifest.json", import.meta.url);
        let manifest;
        try {
            const response = await fetch(manifestUrl);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            manifest = await response.json();
        } catch (error) {
            console.error("No se pudo cargar el manifiesto de tiras animadas.", error);
            return this;
        }

        this.manifest = manifest;
        await Promise.all(Object.entries(manifest).map(([key, definition]) => this.loadImage(key, definition)));
        return this;
    }

    loadImage(key, definition) {
        return new Promise((resolve) => {
            const image = new Image();
            image.onload = () => {
                this.images.set(key, image);
                resolve();
            };
            image.onerror = () => {
                console.error(`No se pudo cargar la tira animada ${key}; se usará el sprite estático.`);
                resolve();
            };
            const filename = definition.file.split("/").pop();
            image.src = new URL(`../assets/frames/${filename}`, import.meta.url).href;
        });
    }

    draw(context, key, frameIndex, x, yBase, width, flip = false) {
        const image = this.images.get(key);
        const definition = this.manifest[key];
        if (!image || !definition || !(width > 0)) return false;

        const frame = ((Math.floor(frameIndex) % definition.frames) + definition.frames) % definition.frames;
        const height = width * definition.frameHeight / definition.frameWidth;
        context.save();
        if (flip) {
            context.translate(x * 2, 0);
            context.scale(-1, 1);
        }
        context.drawImage(
            image,
            frame * definition.frameWidth,
            0,
            definition.frameWidth,
            definition.frameHeight,
            x - width / 2,
            yBase - height,
            width,
            height,
        );
        context.restore();
        return true;
    }
}
