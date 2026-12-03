import { Grid } from "./Grid.js";
import { Plant } from "./Plant.js";
import { WallNut } from "./WallNut.js";
import { PotatoMine } from "./PotatoMine.js";
import { SnowPea } from "./SnowPea.js";
import { Pea } from "./Pea.js";
import { Zombie } from "./Zombie.js";
import { BucketheadZombie } from "./BucketheadZombie.js";
import { PoleVaultingZombie } from "./PoleVaultingZombie.js";
import { LawnMower } from "./LawnMower.js";
import { SunManager } from "./SunManager.js";
import { ParticleSystem } from "./ParticleSystem.js";
import { CombatManager } from "./CombatManager.js";

export class Game {
    constructor(canvas, options) {
        this.canvas = canvas;
        this.context = canvas.getContext("2d");
        if (!this.context) throw new Error("Este navegador no pudo iniciar Canvas 2D.");
        this.options = options;
        this.assets = options.assets ?? null;
        this.boardCache = null;
        this.boardCacheWorldIndex = null;
        this.grid = new Grid();
        this.combat = new CombatManager();
        this.PeaClass = Pea;
        this.plantKeys = ["sunflower", "peashooter"];
        this.upgrades = [];
        this.selectedPlant = null;
        this.level = null;
        this.progress = null;
        this.suns = 50;
        this.score = 0;
        this.elapsed = 0;
        this.waveIndex = 0;
        this.waveSpawned = 0;
        this.waveTimer = 0;
        this.finalWaveAnnounced = false;
        this.speedMultiplier = 1;
        this.state = "loading";
        this.lastFrame = 0;
        this.zombies = [];
        this.peas = [];
        this.mowers = Array.from({ length: this.grid.rows }, (_, row) => new LawnMower(row, this.grid.cellHeight, this.assets));
        this.particles = new ParticleSystem();
        this.sound = options.sound;
        this.sunManager = new SunManager((amount) => {
            this.suns += amount + (this.upgrades.includes("sun_bonus") ? 5 : 0);
            this.options.onResources(this.suns);
            this.sound.playSun();
        }, 8, this.assets);
        this.onPointerDown = this.handlePointerDown.bind(this);
        this.canvas.addEventListener("pointerdown", this.onPointerDown);
        this.frame = this.frame.bind(this);
    }

    load(level, progress, player, tree) {
        this.level = level;
        this.progress = progress;
        this.selectedPlant = null;
        this.plantKeys = ["sunflower", "peashooter"];
        for (const item of player.inventory ?? []) {
            if (item.item_key.startsWith("plant_") && Number(item.quantity) > 0) {
                this.plantKeys.push(item.item_key.slice(6));
            }
        }
        this.upgrades = tree?.upgrades ?? [];
        this.suns = 50 + (this.upgrades.includes("starting_sun") ? 25 : 0);
        this.score = 0;
        this.elapsed = 0;
        this.waveIndex = 0;
        this.waveSpawned = 0;
        this.waveTimer = 0;
        this.finalWaveAnnounced = false;
        this.speedMultiplier = 1;
        this.grid = new Grid(level.world_index);
        this.boardCache = null;
        this.boardCacheWorldIndex = null;
        this.zombies = [];
        this.peas = [];
        const mowerCharges = this.upgrades.includes("gold_mowers") ? 2 : 1;
        this.mowers = Array.from({ length: this.grid.rows }, (_, row) => new LawnMower(row, this.grid.cellHeight, this.assets, mowerCharges));
        this.particles = new ParticleSystem();
        this.sunManager = new SunManager((amount) => {
            this.suns += amount + (this.upgrades.includes("sun_bonus") ? 5 : 0);
            this.options.onResources(this.suns);
            this.sound.playSun();
        }, level.world_index === 1 ? 0 : level.sun_drop_seconds, this.assets);
        this.sunManager.timer = 1;
        this.state = "playing";
        this.options.onResources(this.suns);
        this.options.onScore(this.score);
        this.options.onStatus(`¡Defiende el jardín! Oleada 1 de ${level.waves.length}.`);
        this.lastFrame = 0;
        requestAnimationFrame(this.frame);
    }

    frame(timestamp) {
        if (this.state === "playing") {
            const dt = this.lastFrame ? Math.min((timestamp - this.lastFrame) / 1000, 0.05) : 0;
            this.lastFrame = timestamp;
            this.update(dt * this.speedMultiplier);
        }
        this.draw(timestamp);
        if (this.state === "playing" || this.state === "paused") requestAnimationFrame(this.frame);
    }

    update(dt) {
        this.elapsed += dt;
        this.sunManager.update(dt);
        for (const plant of this.grid.plants()) plant.update(dt, this);
        this.combat.update(this, dt);
        for (const mower of this.mowers) {
            const threat = this.zombies.some((zombie) => !zombie.dead && zombie.row === mower.row && zombie.x < 15);
            if (threat && !mower.used) {
                mower.trigger();
                this.sound.playMower?.();
                this.options.onStatus("¡Podadora activada!");
            }
            mower.update(dt, this.zombies, this.sound, () => this.addScore(100), this.particles);
        }
        this.particles.update(dt);
        this.spawnWaves(dt);

        const escaped = this.zombies.some((zombie) =>
            !zombie.dead && zombie.x < 34 && this.mowers[zombie.row].used && !this.mowers[zombie.row].active,
        );
        if (escaped) {
            this.finish(false);
            return;
        }
        if (this.waveIndex >= this.level.waves.length && this.zombies.length === 0) {
            this.finish(true);
        }
    }

    spawnWaves(dt) {
        const wave = this.level.waves[this.waveIndex];
        if (!wave || this.elapsed < wave.at) return;
        this.waveTimer += dt;
        if (this.waveSpawned === 0 || this.waveTimer >= (wave.spawn_interval ?? 1.35)) {
            this.waveTimer = 0;
            if (this.waveIndex === this.level.waves.length - 1 && !this.finalWaveAnnounced) {
                this.finalWaveAnnounced = true;
                this.sound.playWaveAlert?.();
            }
            const kind = this.chooseZombie(wave);
            const row = Math.floor(Math.random() * this.grid.rows);
            if (kind === "bucket") {
                this.zombies.push(new BucketheadZombie(row, this.level.id, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier, this.assets, this.grid.cellHeight));
            } else if (kind === "pole") {
                this.zombies.push(new PoleVaultingZombie(row, this.level.id, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier, this.assets, this.grid.cellHeight));
            } else {
                this.zombies.push(new Zombie(
                    row,
                    this.level.id,
                    kind,
                    this.level.zombie_speed_multiplier,
                    this.level.zombie_hp_multiplier,
                    this.assets,
                    this.grid.cellHeight,
                ));
            }
            this.sound.playZombieGroan?.();
            this.waveSpawned += 1;
            const waveLabel = this.waveIndex === this.level.waves.length - 1
                ? `¡Se acerca una gran oleada! ${this.waveSpawned}/${wave.count}`
                : `Oleada ${this.waveIndex + 1} de ${this.level.waves.length}: ${this.waveSpawned}/${wave.count}`;
            this.options.onStatus(waveLabel);
            if (this.waveSpawned >= wave.count) {
                this.waveIndex += 1;
                this.waveSpawned = 0;
                this.waveTimer = 0;
            }
        }
    }

    chooseZombie(wave) {
        const roll = Math.random();
        if (this.level.id >= 301 && roll < wave.special_chance * 0.4) return "gargantuar";
        if (this.level.id >= 201 && roll < wave.special_chance * 0.9) {
            return roll < wave.special_chance * 0.4 ? "miner"
                : roll < wave.special_chance * 0.7 ? "balloon" : "catapult";
        }
        if (this.level.id >= 101 && this.level.id <= 200 && roll < wave.special_chance * 0.25) return "football";
        if (this.level.world_index === 2 && roll < wave.special_chance * 0.5) return "snorkel";
        if (this.level.world_index === 2 && roll < wave.special_chance) return "dolphin";
        if (this.level.id > 10 && roll < wave.special_chance) return "pole";
        if (this.level.id > 25 && roll < wave.special_chance + wave.armor_chance * 0.42) return "bucket";
        if (roll < wave.armor_chance) return "cone";
        return "basic";
    }

    handlePointerDown(event) {
        if (this.state !== "playing") return;
        const rect = this.canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * this.canvas.width / rect.width;
        const y = (event.clientY - rect.top) * this.canvas.height / rect.height;
        if (this.sunManager.collectAt(x, y)) return;
        const cell = this.grid.cellAt(x, y);
        if (!cell || !this.selectedPlant || this.grid.get(cell.row, cell.column)) return;
        const definition = Plant.TYPES[this.selectedPlant];
        if (!definition || !this.plantKeys.includes(this.selectedPlant)) return;
        const surface = this.grid.getSurface(cell.row, cell.column);
        if (this.selectedPlant === "lilypad" && !this.grid.isWaterLane(cell.row)) {
            this.options.onStatus("El nenúfar solo se puede plantar en el agua.");
            return;
        }
        if (this.selectedPlant === "flowerpot" && this.grid.worldIndex !== 4) {
            this.options.onStatus("Las macetas solo se usan en el tejado.");
            return;
        }
        if (this.grid.isWaterLane(cell.row) && this.selectedPlant !== "lilypad" && surface?.type !== "lilypad") {
            this.options.onStatus("Necesitas un nenúfar para plantar en el agua.");
            return;
        }
        if (this.grid.worldIndex === 4 && this.selectedPlant !== "flowerpot" && surface?.type !== "flowerpot") {
            this.options.onStatus("Necesitas una maceta para plantar en el tejado.");
            return;
        }
        if (this.suns < definition.cost) {
            this.options.onStatus("No tienes suficientes soles para esa semilla.");
            return;
        }
        const constructors = { wallnut: WallNut, potato: PotatoMine, snowpea: SnowPea };
        const Constructor = constructors[this.selectedPlant];
        const plant = Constructor
            ? new Constructor(cell.row, cell.column, this.grid, this.upgrades)
            : new Plant(this.selectedPlant, cell.row, cell.column, this.grid, this.upgrades, this.assets);
        plant.assets = this.assets;
        if (!this.grid.place(plant)) return;
        this.suns -= definition.cost;
        this.options.onResources(this.suns);
        this.options.onPlantPlaced(this.selectedPlant);
        this.sound.playPlant();
    }

    setSelectedPlant(key) {
        this.selectedPlant = key;
    }

    toggleTurbo() {
        this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
        return this.speedMultiplier;
    }

    setUnlockedPlants(inventory) {
        this.plantKeys = ["sunflower", "peashooter"];
        for (const item of inventory ?? []) {
            if (item.item_key.startsWith("plant_") && Number(item.quantity) > 0) {
                this.plantKeys.push(item.item_key.slice(6));
            }
        }
    }

    addScore(points) {
        this.score += points;
        this.options.onScore(this.score);
    }

    togglePause() {
        if (this.state === "playing") {
            this.state = "paused";
            this.options.onStatus("Partida en pausa.");
        } else if (this.state === "paused") {
            this.state = "playing";
            this.lastFrame = 0;
            this.options.onStatus("¡Defiende el jardín!");
        }
        return this.state;
    }

    finish(won) {
        if (this.state !== "playing") return;
        this.state = won ? "won" : "lost";
        this.options.onFinish(won, this.score);
    }

    draw(timestamp) {
        const context = this.context;
        this.drawBoard(context, timestamp);
        this.sunManager.draw(context, timestamp);
        for (const mower of this.mowers) mower.draw(context);
        for (const plant of this.grid.plants()) plant.draw(context, timestamp);
        for (const pea of this.peas) pea.draw(context);
        for (const zombie of this.zombies) zombie.draw(context, timestamp);
        this.particles.draw(context);
        if (this.state === "paused" || this.state === "won" || this.state === "lost") {
            context.fillStyle = "rgb(24 37 22 / 65%)";
            context.fillRect(0, 0, this.canvas.width, this.canvas.height);
            context.fillStyle = "#fffbe9";
            context.textAlign = "center";
            context.font = "bold 34px system-ui";
            context.fillText(
                this.state === "paused" ? "PAUSA" : this.state === "won" ? "¡JARDÍN A SALVO!" : "¡LOS ZOMBIS ENTRARON!",
                this.canvas.width / 2,
                this.canvas.height / 2,
            );
            context.font = "16px system-ui";
            context.fillText(
                this.state === "paused" ? "Pulsa Reanudar para continuar" : "Usa el botón de nivel para seguir jugando",
                this.canvas.width / 2,
                this.canvas.height / 2 + 34,
            );
        }
    }

    drawBoard(context, timestamp) {
        const worldIndex = this.level?.world_index ?? 0;
        if (!this.boardCache || this.boardCacheWorldIndex !== worldIndex) {
            let cacheCanvas = null;
            if (typeof OffscreenCanvas === "function") {
                cacheCanvas = new OffscreenCanvas(800, 500);
            } else if (typeof document !== "undefined") {
                cacheCanvas = document.createElement("canvas");
                cacheCanvas.width = 800;
                cacheCanvas.height = 500;
            }
            const cacheContext = cacheCanvas?.getContext("2d");
            if (!cacheContext) {
                this.drawBoardContent(context);
                return;
            }
            this.drawBoardContent(cacheContext);
            this.boardCache = cacheCanvas;
            this.boardCacheWorldIndex = worldIndex;
        }
        context.drawImage(this.boardCache, 0, 0);
        if (worldIndex === 2) {
            context.save();
            context.strokeStyle = "rgb(225 251 245 / 40%)";
            for (const row of [2, 3]) {
                const y = row * this.grid.cellHeight;
                for (let x = this.grid.left + (timestamp / 40 % 90); x < 800; x += 90) {
                    context.beginPath();
                    context.moveTo(x, y + this.grid.cellHeight * 0.3);
                    context.quadraticCurveTo(x + 18, y + this.grid.cellHeight * 0.2, x + 36, y + this.grid.cellHeight * 0.3);
                    context.stroke();
                }
            }
            context.restore();
        }
    }

    drawBoardContent(context) {
        const colors = this.level?.world_index === 1
            ? ["#536842", "#5b7048"]
            : this.level?.world_index === 2
                ? ["#73ba8f", "#84c99e"]
                : this.level?.world_index === 3
                    ? ["#89966d", "#95a278"]
                    : this.level?.world_index === 4
                        ? ["#90ad5e", "#a0bb6c"]
                        : ["#83b856", "#91c262"];
        context.clearRect(0, 0, 800, 500);
        const backgroundName = this.level?.world_index === 1 ? "night_background.jpg"
            : this.level?.world_index === 2 ? "pool_day_background.jpg"
                : this.level?.world_index === 4 ? "roof_day_background.jpg"
                    : this.level?.world_index === 3 ? "lawn_background.jpg" : "lawn_day_classic.jpg";
        const background = this.assets?.get(backgroundName);
        const hasBackground = background?.complete && background.naturalWidth > 0;
        if (hasBackground) {
            context.drawImage(background, 0, 0, 800, 500);
        } else {
            context.fillStyle = colors[0];
            context.fillRect(0, 0, 800, 500);
        }
        context.fillStyle = "rgb(24 43 23 / 12%)";
        context.fillRect(0, 0, 800, 500);
        for (let row = 0; row < this.grid.rows; row += 1) {
            const y = row * this.grid.cellHeight;
            context.fillStyle = hasBackground
                ? row % 2 === 0 ? "rgb(0 0 0 / 8%)" : "rgb(255 255 255 / 10%)"
                : colors[row % 2];
            context.fillRect(this.grid.left, y, this.grid.width, this.grid.cellHeight);
            if (this.grid.isWaterLane(row)) {
                context.fillStyle = "rgb(55 155 190 / 50%)";
                context.fillRect(this.grid.left, y, this.grid.width, this.grid.cellHeight);
            }
            for (let column = 0; column < this.grid.columns; column += 1) {
                if ((row + column) % 2 === 0) {
                    context.fillStyle = "rgb(255 255 255 / 7%)";
                    context.fillRect(this.grid.left + column * this.grid.cellWidth, y, this.grid.cellWidth, this.grid.cellHeight);
                }
            }
            context.strokeStyle = "rgb(39 71 30 / 18%)";
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(this.grid.left, y + this.grid.cellHeight - 0.5);
            context.lineTo(800, y + this.grid.cellHeight - 0.5);
            context.stroke();
        }
        if (this.grid.worldIndex === 4) {
            context.strokeStyle = "rgb(92 57 33 / 28%)";
            for (let x = this.grid.left + 35; x < 800; x += 70) {
                context.beginPath();
                context.moveTo(x, 0);
                context.lineTo(x - 45, 500);
                context.stroke();
            }
        }
        context.strokeStyle = "rgb(39 71 30 / 12%)";
        for (let column = 1; column < this.grid.columns; column += 1) {
            const x = this.grid.left + column * this.grid.cellWidth;
            context.beginPath();
            context.moveTo(x, 0);
            context.lineTo(x, 500);
            context.stroke();
        }
        if (this.level?.world_index === 3) {
            context.fillStyle = "rgb(237 239 225 / 12%)";
            context.fillRect(this.grid.left, 0, this.grid.width, 500);
        }
    }

    destroy() {
        this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    }
}
