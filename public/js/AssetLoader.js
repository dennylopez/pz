import { SpriteSheet } from "./SpriteSheet.js";

const REQUIRED_PLANT_ASSETS = [
    "sunflower.png",
    "peashooter.png",
    "repeater.png",
    "gatling_pea.png",
    "snow_pea.png",
    "puff_shroom.png",
    "wallnut.png",
    "potato_mine.png",
    "cherry_bomb.png",
    "chomper.png",
    "zombie_basic.png",
    "zombie_cone.png",
    "zombie_bucket.png",
    "zombie_walk_arm_lost.png",
    "zombie_falling_arm.png",
    "zombie_head_lost.png",
    "zombie_body_collapse.png",
    "sun.png",
    "pea_projectile.png",
    "lawnmower.png",
    "sun_shroom.png",
    "lily_pad.png",
    "flower_pot.png",
    "cabbage_pult.png",
    "corn_pult.png",
    "melon_pult.png",
    "zombie_snorkel.png",
    "zombie_dolphin_rider.png",
    "zombie_miner.png",
    "balloon_zombie.png",
    "gargantuar.png",
    "catapult_zombie.png",
    "imp_zombie.png",
    "football_zombie.png",
    "lawn_day_classic.jpg",
    "night_background.jpg",
    "pool_day_background.jpg",
    "roof_day_background.jpg",
    "lawn_background.jpg",
    "zen_garden_background.jpg",
    "tree_of_wisdom.png",
];

const PRE_SCALE_SIZES = {
    "sunflower.png": [80, 80],
    "sun_shroom.png": [80, 80],
    "peashooter.png": [80, 80],
    "gatling_pea.png": [80, 80],
    "lily_pad.png": [80, 80],
    "flower_pot.png": [80, 80],
    "wallnut.png": [80, 80],
    "potato_mine.png": [80, 80],
    "snow_pea.png": [80, 80],
    "puff_shroom.png": [80, 80],
    "repeater.png": [80, 80],
    "cabbage_pult.png": [80, 80],
    "corn_pult.png": [80, 80],
    "melon_pult.png": [80, 80],
    "chomper.png": [80, 80],
    "cherry_bomb.png": [80, 80],
};

export class AssetLoader {
    constructor(onProgress = () => {}) {
        this.images = new Map();
        this.sources = new Map();
        this.silhouettes = new Map();
        this.spriteSheet = new SpriteSheet();
        this.onProgress = onProgress;
    }

    async load() {
        const total = REQUIRED_PLANT_ASSETS.length + 1;
        let completed = 0;
        const reportProgress = () => {
            completed += 1;
            this.onProgress(completed, total);
        };
        await Promise.all([
            ...REQUIRED_PLANT_ASSETS.map((filename) => this.loadImage(filename).then(reportProgress)),
            this.spriteSheet.load().then(reportProgress),
        ]);
        return this;
    }

    get(filename) {
        return this.images.get(filename) ?? null;
    }

    getSource(filename) {
        return this.sources.get(filename) ?? null;
    }

    getSilhouette(filename) {
        return this.silhouettes.get(filename) ?? null;
    }

    loadImage(filename) {
        return new Promise((resolve) => {
            const image = new Image();
            image.onload = () => {
                this.sources.set(filename, image);
                const [width, height] = this.getRenderSize(filename, image);
                const canvas = this.createCanvas(width, height);
                const context = canvas.getContext("2d");
                if (!context) {
                    const message = `No se pudo preparar el sprite ${filename}.`;
                    console.error(message);
                    this.images.set(filename, null);
                    resolve(null);
                    return;
                }
                context.imageSmoothingEnabled = true;
                context.imageSmoothingQuality = "high";
                context.drawImage(image, 0, 0, width, height);
                this.images.set(filename, canvas);
                if (filename.endsWith(".png")) {
                    this.silhouettes.set(filename, this.createSilhouette(canvas));
                }
                if (filename === "lawnmower.png") {
                    this.images.set("lawnmower_gold.png", this.createTintedVersion(canvas, "#f4cd54"));
                }
                resolve(canvas);
            };
            image.onerror = () => {
                const message = `No se pudo cargar el sprite ${filename}.`;
                console.error(message);
                this.images.set(filename, null);
                resolve(null);
            };
            image.src = new URL(`../assets/${filename}`, import.meta.url).href;
        });
    }

    getRenderSize(filename, image) {
        const fixedSize = PRE_SCALE_SIZES[filename];
        if (fixedSize) return fixedSize;
        if (filename.includes("background") || filename === "lawn_day_classic.jpg") return [800, 500];
        if (filename === "gargantuar.png") return [110, 138];
        if (filename.startsWith("zombie_") || filename.endsWith("_zombie.png")) {
            if (filename === "zombie_falling_arm.png") return [28, 28];
            if (filename === "zombie_head_lost.png") return [30, 30];
            return [72, 96];
        }
        if (filename === "pea_projectile.png") return [20, 20];
        if (filename === "sun.png") return [40, 40];
        if (filename === "lawnmower.png") return [50, 40];
        if (filename === "tree_of_wisdom.png") return [96, 96];
        const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
        return [
            Math.max(1, Math.round(image.naturalWidth * scale)),
            Math.max(1, Math.round(image.naturalHeight * scale)),
        ];
    }

    createCanvas(width, height) {
        const canvas = typeof OffscreenCanvas === "function"
            ? new OffscreenCanvas(width, height)
            : document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        return canvas;
    }

    createSilhouette(sprite) {
        const silhouette = this.createCanvas(sprite.width, sprite.height);
        const context = silhouette.getContext("2d");
        if (!context) return silhouette;
        context.drawImage(sprite, 0, 0);
        context.globalCompositeOperation = "source-atop";
        context.fillStyle = "#fff";
        context.fillRect(0, 0, sprite.width, sprite.height);
        return silhouette;
    }

    createTintedVersion(sprite, color) {
        const tinted = this.createCanvas(sprite.width, sprite.height);
        const context = tinted.getContext("2d");
        if (!context) return tinted;
        context.drawImage(sprite, 0, 0);
        context.globalCompositeOperation = "source-atop";
        context.fillStyle = color;
        context.globalAlpha = 0.55;
        context.fillRect(0, 0, sprite.width, sprite.height);
        return tinted;
    }

}
