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
        this.state = "loading";
        this.lastFrame = 0;
        this.zombies = [];
        this.peas = [];
        this.mowers = Array.from({ length: Grid.ROWS }, (_, row) => new LawnMower(row));
        this.particles = new ParticleSystem();
        this.sound = options.sound;
        this.sunManager = new SunManager((amount) => {
            this.suns += amount + (this.upgrades.includes("sun_bonus") ? 5 : 0);
            this.options.onResources(this.suns);
            this.sound.playSun();
        });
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
        this.grid = new Grid();
        this.zombies = [];
        this.peas = [];
        this.mowers = Array.from({ length: Grid.ROWS }, (_, row) => new LawnMower(row));
        this.particles = new ParticleSystem();
        this.sunManager = new SunManager((amount) => {
            this.suns += amount + (this.upgrades.includes("sun_bonus") ? 5 : 0);
            this.options.onResources(this.suns);
            this.sound.playSun();
        }, level.sun_drop_seconds);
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
            this.update(dt);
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
            const threat = this.zombies.some((zombie) => !zombie.dead && zombie.row === mower.row && zombie.x < 64);
            if (threat && !mower.used) {
                mower.trigger();
                this.sound.playPop();
                this.options.onStatus("¡Podadora activada!");
            }
            mower.update(dt, this.zombies, this.sound, () => this.addScore(100));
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
        if (this.waveSpawned === 0 || this.waveTimer >= 1.35) {
            this.waveTimer = 0;
            const kind = this.chooseZombie(wave);
            const row = Math.floor(Math.random() * Grid.ROWS);
            if (kind === "bucket") {
                this.zombies.push(new BucketheadZombie(row, this.level.id, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier));
            } else if (kind === "pole") {
                this.zombies.push(new PoleVaultingZombie(row, this.level.id, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier));
            } else {
                this.zombies.push(new Zombie(row, this.level.id, kind, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier));
            }
            this.waveSpawned += 1;
            this.options.onStatus(`Oleada ${this.waveIndex + 1} de ${this.level.waves.length}: ${this.waveSpawned}/${wave.count}`);
            if (this.waveSpawned >= wave.count) {
                this.waveIndex += 1;
                this.waveSpawned = 0;
                this.waveTimer = 0;
            }
        }
    }

    chooseZombie(wave) {
        const roll = Math.random();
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
        if (this.suns < definition.cost) {
            this.options.onStatus("No tienes suficientes soles para esa semilla.");
            return;
        }
        const constructors = { wallnut: WallNut, potato: PotatoMine, snowpea: SnowPea };
        const Constructor = constructors[this.selectedPlant];
        const plant = Constructor
            ? new Constructor(cell.row, cell.column, this.grid, this.upgrades)
            : new Plant(this.selectedPlant, cell.row, cell.column, this.grid, this.upgrades);
        if (!this.grid.place(plant)) return;
        this.suns -= definition.cost;
        this.options.onResources(this.suns);
        this.options.onPlantPlaced(this.selectedPlant);
        this.sound.playPlant();
    }

    setSelectedPlant(key) {
        this.selectedPlant = key;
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
        context.fillStyle = "#d7d2a4";
        context.fillRect(0, 0, 80, 500);
        context.fillStyle = "#829a60";
        context.fillRect(0, 0, 80, 500);
        for (let row = 0; row < Grid.ROWS; row += 1) {
            const y = row * 100;
            context.fillStyle = colors[row % 2];
            context.fillRect(Grid.LEFT, y, Grid.WIDTH, 100);
            if (this.level?.world_index === 2 && (row === 1 || row === 3)) {
                context.fillStyle = "rgb(83 171 202 / 42%)";
                context.fillRect(Grid.LEFT, y, Grid.WIDTH, 100);
                context.strokeStyle = "rgb(225 251 245 / 40%)";
                for (let x = 95 + (timestamp / 40 % 90); x < 800; x += 90) {
                    context.beginPath();
                    context.moveTo(x, y + 23);
                    context.quadraticCurveTo(x + 18, y + 16, x + 36, y + 23);
                    context.stroke();
                }
            }
            for (let column = 0; column < Grid.COLUMNS; column += 1) {
                if ((row + column) % 2 === 0) {
                    context.fillStyle = "rgb(255 255 255 / 7%)";
                    context.fillRect(Grid.LEFT + column * this.grid.cellWidth, y, this.grid.cellWidth, 100);
                }
            }
            context.strokeStyle = "rgb(39 71 30 / 18%)";
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(Grid.LEFT, y + 99.5);
            context.lineTo(800, y + 99.5);
            context.stroke();
        }
        context.strokeStyle = "rgb(39 71 30 / 12%)";
        for (let column = 1; column < Grid.COLUMNS; column += 1) {
            const x = Grid.LEFT + column * this.grid.cellWidth;
            context.beginPath();
            context.moveTo(x, 0);
            context.lineTo(x, 500);
            context.stroke();
        }
        if (this.level?.world_index === 3) {
            context.fillStyle = "rgb(237 239 225 / 12%)";
            context.fillRect(Grid.LEFT, 0, Grid.WIDTH, 500);
        }
    }

    destroy() {
        this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    }
}
