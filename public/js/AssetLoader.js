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

export class AssetLoader {
    constructor() {
        this.images = new Map();
    }

    async load() {
        await Promise.all(REQUIRED_PLANT_ASSETS.map((filename) => this.loadImage(filename)));
        return this;
    }

    get(filename) {
        return this.images.get(filename) ?? null;
    }

    loadImage(filename) {
        return new Promise((resolve) => {
            const image = new Image();
            image.onload = () => {
                this.images.set(filename, image);
                resolve(image);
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

}
