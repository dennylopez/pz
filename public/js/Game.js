import { Grid } from "./Grid.js?v=4";
import { Plant } from "./Plant.js?v=4";
import { CanvasUI } from "./CanvasUI.js?v=7";
import { WallNut } from "./WallNut.js";
import { PotatoMine } from "./PotatoMine.js";
import { SnowPea } from "./SnowPea.js";
import { Pea } from "./Pea.js?v=3";
import { Zombie } from "./Zombie.js?v=5";
import { BucketheadZombie } from "./BucketheadZombie.js";
import { PoleVaultingZombie } from "./PoleVaultingZombie.js";
import { LawnMower } from "./LawnMower.js?v=6";
import { SunManager } from "./SunManager.js?v=3";
import { ParticleSystem } from "./ParticleSystem.js?v=2";
import { CombatManager } from "./CombatManager.js?v=3";
import { BALANCE } from "./balance.js?v=2";

export class Game {
    constructor(canvas, options) {
        this.canvas = canvas;
        this.context = canvas.getContext("2d");
        if (!this.context) throw new Error("Este navegador no pudo iniciar Canvas 2D.");
        this.logicalWidth = canvas.width;
        this.logicalHeight = canvas.height;
        this.dpr = 1;
        this.resizeCanvas = this.resizeCanvas.bind(this);
        window.addEventListener("resize", this.resizeCanvas);
        this.resizeCanvas();
        this.options = options;
        this.ui = new CanvasUI(this);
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
        this.waveAnnouncement = "";
        this.waveAnnouncementTime = 0;
        this.seedCooldownMultiplier = 1;
        this.speedMultiplier = 1;
        this.state = "menu";
        this.lastFrame = 0;
        this.gameTime = 0;
        this.fpsEnabled = options.getDefaultFps?.() ?? false;
        this.fpsFrames = 0;
        this.fpsStartedAt = 0;
        this.fpsValue = 0;
        this.zombies = [];
        this.peas = [];
        this.availableSeeds = ["sunflower", "peashooter"];
        this.seedSelection = [...this.availableSeeds];
        this.seedCooldowns = new Map();
        this.seedCooldownMultiplier = 1;
        this.activePointerId = null;
        this.selectedMapWorld = 0;
        this.mapPage = 0;
        this.pointerPosition = { x: -1, y: -1 };
        this.panelData = null;
        this.panelError = "";
        this.panelLoading = false;
        this.panelReturnState = null;
        this.uiPressedUntil = 0;
        this.mowers = Array.from({ length: this.grid.rows }, (_, row) => new LawnMower(row, this.grid, this.assets));
        this.particles = new ParticleSystem();
        this.sound = options.sound;
        this.sunManager = new SunManager((amount) => {
            this.suns += amount + (this.upgrades.includes("sun_bonus") ? 5 : 0);
            this.options.onResources(this.suns);
            this.sound.playSun();
        }, BALANCE.economy.skySunIntervalByWorld[0], this.assets, this.grid);
        this.onPointerDown = this.handlePointerDown.bind(this);
        this.onPointerMove = this.handlePointerMove.bind(this);
        this.onPointerUp = this.handlePointerUp.bind(this);
        this.onPointerCancel = this.clearPointer.bind(this);
        this.onPointerLeave = () => { this.pointerPosition = { x: -1, y: -1 }; };
        this.canvas.addEventListener("pointerdown", this.onPointerDown);
        this.canvas.addEventListener("pointermove", this.onPointerMove);
        this.canvas.addEventListener("pointerup", this.onPointerUp);
        this.canvas.addEventListener("pointercancel", this.onPointerCancel);
        this.canvas.addEventListener("pointerleave", this.onPointerLeave);
        this.onKeyDown = this.handleKeyDown.bind(this);
        window.addEventListener("keydown", this.onKeyDown);
        this.onVisibilityChange = this.handleVisibilityChange.bind(this);
        document.addEventListener("visibilitychange", this.onVisibilityChange);
        this.onWindowBlur = () => {
            if (this.state === "playing") this.togglePause();
        };
        window.addEventListener("blur", this.onWindowBlur);
        this.frame = this.frame.bind(this);
        requestAnimationFrame(this.frame);
    }

    resizeCanvas() {
        this.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
        const width = Math.round(this.logicalWidth * this.dpr);
        const height = Math.round(this.logicalHeight * this.dpr);
        if (this.canvas.width !== width) this.canvas.width = width;
        if (this.canvas.height !== height) this.canvas.height = height;
        const cssScale = this.canvas.getBoundingClientRect().width / this.logicalWidth * 1.08;
        this.minimumTouchTarget = window.matchMedia("(orientation: portrait)").matches
            ? 0
            : 44 / Math.max(cssScale, 0.01);
    }

    load(level, progress, player, tree, selectedSeeds = this.seedSelection, debugRun = false) {
        this.debugRun = debugRun;
        this.level = level;
        this.progress = progress;
        this.player = player;
        this.tree = tree;
        this.selectedPlant = null;
        this.availableSeeds = ["sunflower", "peashooter"];
        for (const item of player.inventory ?? []) {
            if (item.item_key.startsWith("plant_") && Number(item.quantity) > 0) {
                this.availableSeeds.push(item.item_key.slice(6));
            }
        }
        this.availableSeeds = [...new Set(this.availableSeeds)].filter((key) => Plant.TYPES[key]);
        this.seedSlotLimit = 8;
        this.seedSelection = this.availableSeeds.filter((key) => selectedSeeds.includes(key)).slice(0, this.seedSlotLimit);
        this.plantKeys = this.seedSelection.length ? [...this.seedSelection] : this.availableSeeds.slice(0, this.seedSlotLimit);
        this.upgrades = tree?.upgrades ?? [];
        this.seedCooldownMultiplier = BALANCE.economy.seedCooldownMultiplier
            * (this.upgrades.includes("seed_cooldown") ? BALANCE.economy.seedCooldownUpgradeMultiplier : 1);
        this.suns = level.starting_sun
            + (this.upgrades.includes("starting_sun") ? BALANCE.economy.startingSunUpgrade : 0);
        this.score = 0;
        this.elapsed = 0;
        this.waveIndex = 0;
        this.waveSpawned = 0;
        this.waveTimer = 0;
        this.finalWaveAnnounced = false;
        this.waveAnnouncement = "";
        this.waveAnnouncementTime = 0;
        this.speedMultiplier = this.options.getDefaultTurbo?.() === 2 ? 2 : 1;
        this.seedCooldowns.clear();
        this.grid = new Grid(level.world_index);
        this.boardCache = null;
        this.boardCacheWorldIndex = null;
        this.zombies = [];
        this.peas = [];
        const mowerCharges = this.upgrades.includes("gold_mowers") ? 2 : 1;
        this.mowers = Array.from({ length: this.grid.rows }, (_, row) => new LawnMower(row, this.grid, this.assets, mowerCharges));
        this.particles = new ParticleSystem();
        this.sunManager = new SunManager((amount) => {
            this.suns += amount + (this.upgrades.includes("sun_bonus") ? 5 : 0);
            this.options.onResources(this.suns);
            this.sound.playSun();
        }, level.sun_drop_seconds, this.assets, this.grid);
        this.sound.setWorld(level.world_index);
        this.sunManager.timer = BALANCE.economy.firstSkySunDelay;
        this.prepareBoardCache();
        this.state = "playing";
        this.sound.setPaused(false);
        this.options.onResources(this.suns);
        this.options.onScore?.(this.score);
        this.options.onStatus(`¡Defiende el jardín! Oleada 1 de ${level.waves.length}.`);
        this.reward = null;
        this.stars = 0;
        this.lastFrame = 0;
        this.gameTime = 0;
    }

    frame(timestamp) {
        this.fpsFrames += 1;
        if (!this.fpsStartedAt) this.fpsStartedAt = timestamp;
        if (timestamp - this.fpsStartedAt >= 1000) {
            this.fpsValue = Math.round(this.fpsFrames * 1000 / (timestamp - this.fpsStartedAt));
            this.fpsFrames = 0;
            this.fpsStartedAt = timestamp;
        }
        if (this.state === "playing") {
            const dt = this.lastFrame ? Math.min((timestamp - this.lastFrame) / 1000, 0.05) : 0;
            this.lastFrame = timestamp;
            const gameDt = dt * this.speedMultiplier;
            this.gameTime += gameDt;
            this.update(gameDt);
        }
        this.draw(this.gameTime);
        if (this.fpsEnabled) this.drawFps();
        if (this.state !== "destroyed") requestAnimationFrame(this.frame);
    }

    handleKeyDown(event) {
        const target = event.target;
        if (!["KeyB", "KeyF", "KeyG", "Escape", "KeyP"].includes(event.code) || event.repeat || event.ctrlKey || event.metaKey || event.altKey
            || target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName)) return;
        if (event.code === "KeyB") {
            event.preventDefault();
            this.debugMode = !this.debugMode;
            this.debugWavesVisible = false;
        } else if (event.code === "KeyF") {
            event.preventDefault();
            this.toggleFps();
        } else if (event.code === "KeyG") {
            event.preventDefault();
            this.gridDebug = !this.gridDebug;
        } else if (this.state === "playing" || this.state === "paused") {
            event.preventDefault();
            this.togglePause();
        }
    }

    handleVisibilityChange() {
        if (document.visibilityState === "hidden" && this.state === "playing") this.togglePause();
    }

    showMap(progress = this.progress) {
        this.progress = progress;
        const currentLevel = Number(progress?.current_level ?? 1);
        this.selectedMapWorld = this.ui.worldIndexForLevel(currentLevel);
        const levelsInWorld = Array.from({ length: 400 }, (_, index) => index + 1)
            .filter((level) => this.ui.worldIndexForLevel(level) === this.selectedMapWorld);
        this.mapPage = Math.floor(Math.max(0, levelsInWorld.indexOf(currentLevel)) / 20);
        this.state = "map";
    }

    showSeedSelection(level, progress, player, tree) {
        this.level = level;
        this.progress = progress;
        this.player = player;
        this.tree = tree;
        this.availableSeeds = [...new Set([
            "sunflower",
            "peashooter",
            ...(player.inventory ?? [])
                .filter((item) => item.item_key.startsWith("plant_") && Number(item.quantity) > 0)
                .map((item) => item.item_key.slice(6)),
        ])].filter((key) => Plant.TYPES[key]);
        this.seedSlotLimit = 8;
        this.seedSelection = this.availableSeeds.slice(0, this.seedSlotLimit);
        this.state = "seeds";
    }

    drawFps() {
        const context = this.context;
        context.fillStyle = "rgb(0 0 0 / 65%)";
        context.fillRect(8, 466, 78, 26);
        context.fillStyle = "#fff";
        context.font = "bold 14px system-ui";
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.fillText(`${this.fpsValue} FPS`, 16, 479);
    }

    update(dt) {
        this.elapsed += dt;
        this.waveAnnouncementTime = Math.max(0, this.waveAnnouncementTime - dt);
        for (const [seed, remaining] of this.seedCooldowns) {
            if (remaining <= dt) this.seedCooldowns.delete(seed);
            else this.seedCooldowns.set(seed, remaining - dt);
        }
        this.sunManager.update(dt);
        for (const plant of this.grid.plants()) plant.update(dt, this);
        this.combat.update(this, dt);
        for (const mower of this.mowers) {
            const threat = this.zombies.some((zombie) => !zombie.dead && zombie.row === mower.row && zombie.x < this.grid.left);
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
            !zombie.dead && zombie.x < this.grid.left && this.mowers[zombie.row].used && !this.mowers[zombie.row].active,
        );
        if (escaped) {
            this.finish(false);
            return;
        }
        if (this.waveIndex >= this.level.waves.length && this.zombies.length === 0 && !this.reward) {
            this.reward = {
                x: this.grid.left + this.grid.width / 2,
                y: this.grid.rowGroundY(this.grid.rows - 1) - 30,
            };
            this.options.onStatus("¡La última criatura dejó una bolsa de monedas! Recógela.");
        }
    }

    spawnWaves(dt) {
        const wave = this.level.waves[this.waveIndex];
        if (!wave || this.elapsed < wave.at) return;
        this.waveTimer += dt;
        if (this.waveSpawned === 0 || this.waveTimer >= (wave.spawn_interval ?? 1.35)) {
            this.waveTimer = 0;
            if (wave.big && (this.waveIndex !== this.level.waves.length - 1 || !this.finalWaveAnnounced)) {
                if (this.waveIndex === this.level.waves.length - 1) this.finalWaveAnnounced = true;
                this.waveAnnouncement = this.waveIndex === this.level.waves.length - 1
                    ? "¡Última oleada!"
                    : "¡Se acerca una oleada grande!";
                this.waveAnnouncementTime = 3;
                this.sound.playWaveAlert?.();
            }
            const kind = this.chooseZombie(wave);
            const row = Math.floor(Math.random() * this.grid.rows);
            if (kind === "bucket") {
                this.zombies.push(new BucketheadZombie(row, this.level.id, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier, this.assets, this.grid));
            } else if (kind === "pole") {
                this.zombies.push(new PoleVaultingZombie(row, this.level.id, this.level.zombie_speed_multiplier, this.level.zombie_hp_multiplier, this.assets, this.grid));
            } else {
                const basicSpeedRange = kind === "basic" && Number.isFinite(this.level.basic_speed_min)
                    ? { min: this.level.basic_speed_min, max: this.level.basic_speed_max }
                    : null;
                this.zombies.push(new Zombie(
                    row,
                    this.level.id,
                    kind,
                    this.level.zombie_speed_multiplier,
                    this.level.zombie_hp_multiplier,
                    this.assets,
                    this.grid,
                    basicSpeedRange,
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
        if (this.level.world_index === 0
            && this.level.id >= BALANCE.tutorial.earlyDay.specialChanceFrom
            && this.level.id <= BALANCE.tutorial.earlyDay.lastLevel
            && roll < wave.special_chance) return "pole";
        if (this.level.id > 10 && roll < wave.special_chance) return "pole";
        if (this.level.id > 25 && roll < wave.special_chance + wave.armor_chance * 0.42) return "bucket";
        if (roll < wave.armor_chance) return "cone";
        return "basic";
    }

    handlePointerDown(event) {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        if (this.activePointerId !== null) return;
        this.activePointerId = event.pointerId;
        if (this.canvas.setPointerCapture) this.canvas.setPointerCapture(event.pointerId);
        this.sound.unlock?.();
        const { x, y } = this.pointerToGamePoint(event);
        this.pointerPosition = { x, y };
        this.pointerStartPoint = { x, y };
        this.pointerStartAction = this.ui.hitTest(x, y);
        if (x < 0 || x > 800 || y < 0 || y > 500) return;
        if (this.state !== "playing") {
            this.handleUiPointer(x, y);
            return;
        }
        this.handleGamePointer(x, y);
    }

    pointerToGamePoint(event) {
        const rect = this.canvas.getBoundingClientRect();
        const canvasX = (event.clientX - rect.left) * this.logicalWidth / rect.width;
        const canvasY = (event.clientY - rect.top) * this.logicalHeight / rect.height;
        return { x: (canvasX - 48) / 1.08, y: canvasY / 1.08 };
    }

    handlePointerUp(event) {
        if (event.pointerId !== this.activePointerId) return;
        const point = this.pointerToGamePoint(event);
        const start = this.pointerStartPoint;
        const dragFromSeed = this.pointerStartAction?.startsWith("plant:");
        if (dragFromSeed && start && Math.hypot(point.x - start.x, point.y - start.y) >= 12
            && point.x >= 0 && point.x <= 800 && point.y >= 0 && point.y <= 500
            && this.state === "playing") {
            this.pointerPosition = point;
            this.handleGamePointer(point.x, point.y);
        }
        this.clearPointer();
    }

    clearPointer() {
        this.activePointerId = null;
        this.pointerStartPoint = null;
        this.pointerStartAction = null;
    }

    handlePointerMove(event) {
        const point = this.pointerToGamePoint(event);
        this.pointerPosition = point.x >= 0 && point.x <= 800 && point.y >= 0 && point.y <= 500
            ? point
            : { x: -1, y: -1 };
        this.canvas.style.cursor = this.ui.hitTest(this.pointerPosition.x, this.pointerPosition.y) ? "pointer" : "default";
    }

    handleGamePointer(x, y) {
        if (this.reward && Math.hypot(this.reward.x - x, this.reward.y - y) < 38) {
            this.reward = null;
            this.finish(true);
            return;
        }
        if (this.sunManager.collectAt(x, y)) return;
        const hudAction = this.ui.hitTest(x, y);
        if (hudAction) {
            this.performUiAction(hudAction);
            return;
        }
        const cell = this.grid.cellAt(x, y);
        if (!cell || !this.selectedPlant) return;
        if (this.selectedPlant === "shovel") {
            const target = this.grid.get(cell.row, cell.column) ?? this.grid.getSurface(cell.row, cell.column);
            if (target) {
                this.grid.remove(target);
                this.selectedPlant = null;
                this.shovelSelected = false;
            }
            return;
        }
        if (this.grid.get(cell.row, cell.column)) return;
        const definition = Plant.TYPES[this.selectedPlant];
        if (!definition || !this.plantKeys.includes(this.selectedPlant)) return;
        if (this.suns < definition.cost || (this.seedCooldowns.get(this.selectedPlant) ?? 0) > 0) return;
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
        this.seedCooldowns.set(this.selectedPlant, definition.recharge * this.seedCooldownMultiplier);
        this.particles.burst(plant.x, this.grid.rowGroundY(plant.row, plant.x) - 5, "#a6895b", 7);
        this.options.onResources(this.suns);
        this.options.onPlantPlaced?.(this.selectedPlant);
        this.sound.playPlant();
        this.selectedPlant = null;
    }

    handleUiPointer(x, y) {
        const action = this.ui.hitTest(x, y);
        if (action) {
            this.uiPressedUntil = performance.now() + 120;
            this.performUiAction(action);
        }
    }

    performUiAction(action) {
        if (action === "play") this.showMap();
        else if (action === "back") this.state = "menu";
        else if (action === "back-map") this.state = "map";
        else if (action === "pause") this.togglePause();
        else if (action === "continue") this.togglePause();
        else if (action === "map") this.showMap();
        else if (action === "restart") this.options.onRestart?.();
        else if (action === "next-level") {
            this.options.onSelectLevel?.(Math.min(400, (this.level?.id ?? 1) + 1), this.debugRun);
        }
        else if (action === "shovel" || action === "select-shovel") this.selectedPlant = this.selectedPlant === "shovel" ? null : "shovel";
        else if (action === "open:gallery") this.state = "gallery";
        else if (action === "open:garden" || action === "open:tree" || action === "open:shop") {
            this.panelReturnState = this.state;
            this.panelData = null;
            this.panelError = "";
            this.panelLoading = true;
            this.state = action.slice(5);
            this.options.onOpenCanvasScreen?.(this.state);
        } else if (action === "back-panel") {
            this.state = this.panelReturnState ?? "menu";
            this.panelReturnState = null;
            this.panelData = null;
            this.panelError = "";
            this.panelLoading = false;
        } else if (action.startsWith("garden:")) {
            const [, slot, gardenAction] = action.split(":");
            this.options.onGardenAction?.(Number(slot), gardenAction);
        } else if (action === "tree:feed") {
            this.options.onFeedTree?.();
        } else if (action.startsWith("shop:buy:")) {
            this.options.onBuyItem?.(action.slice("shop:buy:".length));
        } else if (action === "options") this.state = "options";
        else if (action === "toggle-sound") this.sound.toggle();
        else if (action === "toggle-music") this.options.onToggleMusic?.();
        else if (action === "toggle-turbo") this.toggleTurbo();
        else if (action === "fullscreen") this.toggleFullscreen();
        else if (action === "toggle-default-turbo") this.options.onToggleDefaultTurbo?.();
        else if (action === "toggle-fps") this.toggleFps();
        else if (action === "debug:suns") {
            this.suns += 500;
            this.options.onResources(this.suns);
        } else if (action === "debug:next-level") {
            const nextLevel = Math.min(400, (this.level?.id ?? this.progress?.current_level ?? 1) + 1);
            this.options.onSelectLevel?.(nextLevel, true);
        } else if (action === "debug:waves") {
            this.debugWavesVisible = !this.debugWavesVisible;
        }
        else if (action.startsWith("volume:")) {
            const [, channel, direction] = action.split(":");
            const change = direction === "up" ? 0.05 : -0.05;
            if (channel === "sound") {
                this.sound.setSoundVolume(Math.round((this.sound.soundVolume + change) * 100) / 100);
            } else if (channel === "music") {
                this.sound.setMusicVolume(Math.round((this.sound.musicVolume + change) * 100) / 100);
            }
        }
        else if (action.startsWith("seed-choice:")) {
            const key = action.slice(12);
            if (this.seedSelection.includes(key)) this.seedSelection = this.seedSelection.filter((item) => item !== key);
            else if (this.seedSelection.length < this.seedSlotLimit) this.seedSelection.push(key);
        } else if (action.startsWith("plant:")) {
            const key = action.slice(6);
            this.selectedPlant = this.selectedPlant === key ? null : key;
        } else if (action === "start-level") this.options.onPlayLevel?.([...this.seedSelection]);
        else if (action.startsWith("select-level:")) {
            this.options.onSelectLevel?.(Number(action.slice(13)));
        } else if (action.startsWith("world:")) {
            this.selectedMapWorld = Number(action.slice(6));
            this.mapPage = 0;
        } else if (action.startsWith("page:")) {
            this.mapPage = Math.max(0, Number(action.slice(5)));
        }
    }

    setSelectedPlant(key) {
        this.selectedPlant = key;
    }

    toggleTurbo() {
        this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
        return this.speedMultiplier;
    }

    toggleFps() {
        this.fpsEnabled = !this.fpsEnabled;
        this.options.onFpsChange?.(this.fpsEnabled);
        return this.fpsEnabled;
    }

    toggleFullscreen() {
        const operation = document.fullscreenElement
            ? document.exitFullscreen?.()
            : this.canvas.parentElement?.requestFullscreen?.();
        if (!operation) {
            this.options.onStatus("La pantalla completa no está disponible en este navegador.");
            return;
        }
        operation.catch((error) => {
            this.options.onStatus(error instanceof Error ? error.message : "No se pudo cambiar a pantalla completa.");
        });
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
        this.options.onScore?.(this.score);
    }

    togglePause() {
        if (this.state === "playing") {
            this.state = "paused";
            this.lastFrame = 0;
            this.sound.setPaused?.(true);
            this.options.onStatus("Partida en pausa.");
        } else if (this.state === "paused") {
            this.state = "playing";
            this.lastFrame = 0;
            this.sound.setPaused?.(false);
            this.options.onStatus("¡Defiende el jardín!");
        }
        return this.state;
    }

    finish(won) {
        if (this.state !== "playing") return;
        this.stars = won ? (this.score >= 1200 ? 3 : this.score >= 600 ? 2 : 1) : 0;
        this.state = won ? "won" : "lost";
        if (won) this.sound.playVictory?.();
        else this.sound.playDefeat?.();
        this.options.onFinish(won, this.score);
    }

    draw(timestamp) {
        const context = this.context;
        context.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        context.fillStyle = "#13231a";
        context.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
        context.setTransform(this.dpr * 1.08, 0, 0, this.dpr * 1.08, 48 * this.dpr, 0);
        this.ui.areas = [];
        if (["menu", "map", "seeds", "options", "garden", "tree", "shop", "gallery"].includes(this.state)) {
            this.ui.draw(context);
            return;
        }
        this.drawBoard(context, timestamp);
        const drawQueue = [];
        for (const mower of this.mowers) drawQueue.push({ row: mower.row, x: mower.x, kind: "mower", entity: mower });
        for (const plant of this.grid.plants()) drawQueue.push({ row: plant.row, x: plant.x, kind: "plant", entity: plant });
        for (const pea of this.peas) drawQueue.push({ row: pea.row, x: pea.x, kind: "pea", entity: pea });
        for (const zombie of this.zombies) drawQueue.push({ row: zombie.row, x: zombie.x, kind: "zombie", entity: zombie });
        drawQueue.sort((a, b) => a.row - b.row || a.x - b.x);
        for (const item of drawQueue) {
            if (item.kind === "mower") item.entity.draw(context);
            else if (item.kind === "plant") item.entity.draw(context, timestamp);
            else if (item.kind === "pea") item.entity.draw(context);
            else item.entity.draw(context, timestamp);
        }
        this.sunManager.draw(context, timestamp);
        this.particles.draw(context);
        this.drawPlantPreview(context);
        if (this.reward) this.drawReward(context, timestamp);
        if (this.gridDebug) this.drawGridDebug(context);
        this.ui.draw(context);
    }

    drawBoard(context, timestamp) {
        const worldIndex = this.level?.world_index ?? 0;
        if (!this.boardCache || this.boardCacheWorldIndex !== worldIndex) {
            this.drawBoardContent(context);
            return;
        }
        context.drawImage(this.boardCache, 0, 0);
        if (worldIndex === 2) {
            context.save();
            context.strokeStyle = "rgb(225 251 245 / 40%)";
            for (const row of [2, 3]) {
                const y = this.grid.rowGroundY(row) - this.grid.cellHeight * 0.7;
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

    prepareBoardCache() {
        const cacheCanvas = typeof OffscreenCanvas === "function"
            ? new OffscreenCanvas(800, 500)
            : document.createElement("canvas");
        cacheCanvas.width = 800;
        cacheCanvas.height = 500;
        const cacheContext = cacheCanvas.getContext("2d");
        if (!cacheContext) throw new Error("No se pudo preparar el fondo del tablero.");
        this.drawBoardContent(cacheContext);
        this.boardCache = cacheCanvas;
        this.boardCacheWorldIndex = this.level?.world_index ?? 0;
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
        const hasBackground = background?.width > 0 && background?.height > 0;
        if (hasBackground) {
            context.drawImage(background, 0, 0, 800, 500);
        } else {
            context.fillStyle = colors[0];
            context.fillRect(0, 0, 800, 500);
        }
        if (this.grid.worldIndex === 4 && !hasBackground) {
            context.fillStyle = "#806448";
            context.fillRect(0, 0, this.grid.left, 500);
            context.strokeStyle = "rgb(49 35 25 / 40%)";
            context.lineWidth = 2;
            for (let y = 16; y < 500; y += 38) {
                context.beginPath();
                context.moveTo(0, y);
                context.lineTo(this.grid.left, y);
                context.stroke();
            }
            for (let x = 35; x < this.grid.left; x += 58) {
                context.beginPath();
                context.moveTo(x, 0);
                context.lineTo(x, 500);
                context.stroke();
            }
        }
        context.fillStyle = "rgb(24 43 23 / 12%)";
        context.fillRect(0, 0, 800, 500);
        if (this.grid.worldIndex === 0 && hasBackground) {
            this.patchBackgroundMowers(context);
        }
        if (this.grid.worldIndex !== 4 && !hasBackground) {
            context.fillStyle = this.grid.worldIndex === 1 ? "#596044" : "#806448";
            context.fillRect(0, 0, this.grid.left, 500);
            context.strokeStyle = "rgb(45 37 25 / 28%)";
            context.lineWidth = 2;
            for (let y = 16; y < 500; y += 38) {
                context.beginPath();
                context.moveTo(0, y);
                context.lineTo(this.grid.left, y);
                context.stroke();
            }
        }
        for (let row = 0; row < this.grid.rows; row += 1) {
            const centerX = this.grid.left + this.grid.width / 2;
            const y = row === 0 ? this.grid.top : this.grid.rowGroundY(row - 1, centerX);
            const rowBottom = this.grid.rowGroundY(row, centerX);
            const rowHeight = rowBottom - y;
            context.fillStyle = hasBackground
                ? row % 2 === 0 ? "rgb(0 0 0 / 8%)" : "rgb(255 255 255 / 10%)"
                : colors[row % 2];
            context.fillRect(this.grid.left, y, this.grid.width, rowHeight);
            if (this.grid.isWaterLane(row)) {
                context.fillStyle = "rgb(55 155 190 / 50%)";
                context.fillRect(this.grid.left, y, this.grid.width, rowHeight);
            }
            for (let column = 0; column < this.grid.columns; column += 1) {
                if ((row + column) % 2 === 0) {
                    context.fillStyle = "rgb(255 255 255 / 7%)";
                    context.fillRect(this.grid.left + column * this.grid.cellWidth, y, this.grid.cellWidth, rowHeight);
                }
            }
            context.strokeStyle = "rgb(39 71 30 / 18%)";
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(this.grid.left, rowBottom - 0.5);
            context.lineTo(this.grid.left + this.grid.width, rowBottom - 0.5);
            context.stroke();
        }
        if (this.grid.worldIndex === 4) {
            context.strokeStyle = "rgb(92 57 33 / 28%)";
            for (let x = this.grid.left + 35; x < this.grid.left + this.grid.width; x += 70) {
                context.beginPath();
                context.moveTo(x, 0);
                context.lineTo(x - 45, this.grid.rowGroundY(this.grid.rows - 1, x));
                context.stroke();
            }
        }
        context.strokeStyle = "rgb(39 71 30 / 12%)";
        for (let column = 1; column < this.grid.columns; column += 1) {
            const x = this.grid.left + column * this.grid.cellWidth;
            context.beginPath();
            context.moveTo(x, this.grid.rowGroundY(0, x) - this.grid.cellHeight);
            context.lineTo(x, this.grid.rowGroundY(this.grid.rows - 1, x));
            context.stroke();
        }
        if (this.level?.world_index === 3) {
            context.fillStyle = "rgb(237 239 225 / 12%)";
            context.fillRect(this.grid.left, 0, this.grid.width, 500);
        }
    }

    patchBackgroundMowers(context) {
        const centerX = this.grid.left + this.grid.width / 2;
        for (let row = 0; row < this.grid.rows; row += 1) {
            const x = this.grid.left - 64;
            const y = this.grid.rowCenterY(row, centerX) - 31;
            context.fillStyle = "#bcb39e";
            context.fillRect(x, y, 64, 62);
            context.strokeStyle = "rgb(80 70 53 / 20%)";
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(x, y + 20);
            context.lineTo(x + 64, y + 20);
            context.moveTo(x, y + 41);
            context.lineTo(x + 64, y + 41);
            context.moveTo(x + 32, y);
            context.lineTo(x + 32, y + 20);
            context.moveTo(x + 19, y + 20);
            context.lineTo(x + 19, y + 41);
            context.moveTo(x + 45, y + 41);
            context.lineTo(x + 45, y + 62);
            context.stroke();
        }
    }

    drawGridDebug(context) {
        context.save();
        context.strokeStyle = "rgb(255 255 255 / 72%)";
        context.lineWidth = 1;
        for (let column = 0; column <= this.grid.columns; column += 1) {
            const x = this.grid.left + column * this.grid.cellWidth;
            context.beginPath();
            context.moveTo(x, this.grid.rowGroundY(0, x) - this.grid.cellHeight);
            context.lineTo(x, this.grid.rowGroundY(this.grid.rows - 1, x));
            context.stroke();
        }
        for (let row = 0; row < this.grid.rows; row += 1) {
            const top = row === 0
                ? this.grid.rowGroundY(0) - this.grid.cellHeight
                : this.grid.rowGroundY(row - 1);
            const ground = this.grid.rowGroundY(row);
            context.beginPath();
            context.moveTo(this.grid.left, top);
            context.lineTo(this.grid.left + this.grid.width, top);
            context.stroke();
            context.strokeStyle = "#ffe07a";
            context.beginPath();
            context.moveTo(this.grid.left, ground);
            context.lineTo(this.grid.left + this.grid.width, ground);
            context.stroke();
            context.strokeStyle = "rgb(255 255 255 / 72%)";
        }
        context.restore();
    }

    canPlaceAt(cell, key) {
        const definition = Plant.TYPES[key];
        if (!cell || !definition || !this.plantKeys.includes(key) || this.grid.get(cell.row, cell.column)) return false;
        if (this.suns < definition.cost || (this.seedCooldowns.get(key) ?? 0) > 0) return false;
        const surface = this.grid.getSurface(cell.row, cell.column);
        if ((key === "lilypad" || key === "flowerpot") && surface) return false;
        if (key === "lilypad" && !this.grid.isWaterLane(cell.row)) return false;
        if (key === "flowerpot" && this.grid.worldIndex !== 4) return false;
        if (this.grid.isWaterLane(cell.row) && key !== "lilypad" && surface?.type !== "lilypad") return false;
        if (this.grid.worldIndex === 4 && key !== "flowerpot" && surface?.type !== "flowerpot") return false;
        return true;
    }

    drawPlantPreview(context) {
        const key = this.selectedPlant;
        if (this.state !== "playing" || !key || key === "shovel") return;
        const cell = this.grid.cellAt(this.pointerPosition.x, this.pointerPosition.y);
        if (!cell) return;
        const definition = Plant.TYPES[key];
        if (!definition) return;
        const { x } = this.grid.cellCenter(cell.row, cell.column);
        const groundY = this.grid.rowGroundY(cell.row, x) - 4;
        const size = this.grid.cellHeight * 0.95;
        const sprite = this.assets?.get(definition.asset);
        context.save();
        context.translate(x, groundY);
        context.globalAlpha = 0.62;
        if (sprite?.width > 0 && sprite?.height > 0) {
            context.drawImage(sprite, -size / 2, -size, size, size);
        } else {
            context.font = `${Math.round(size * 0.65)}px system-ui`;
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(definition.icon, 0, -size / 2);
        }
        context.globalCompositeOperation = "source-atop";
        context.fillStyle = this.canPlaceAt(cell, key) ? "rgba(80, 190, 75, 0.38)" : "rgba(225, 52, 45, 0.55)";
        context.fillRect(-size / 2, -size, size, size);
        context.restore();
    }

    drawReward(context, time) {
        const { x, y } = this.reward;
        const bob = Math.sin(time / 180) * 4;
        context.save();
        context.translate(x, y + bob);
        context.fillStyle = "rgb(31 39 22 / 24%)";
        context.beginPath();
        context.ellipse(0, 5 - bob, 20, 6, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#8d5b31";
        context.beginPath();
        context.moveTo(-14, -9);
        context.quadraticCurveTo(-17, 8, 0, 10);
        context.quadraticCurveTo(17, 8, 14, -9);
        context.closePath();
        context.fill();
        context.fillStyle = "#d4ae53";
        context.beginPath();
        context.ellipse(0, -9, 14, 5, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "#f4dfa0";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(-8, -9);
        context.lineTo(8, -9);
        context.stroke();
        context.fillStyle = "#f4dfa0";
        context.font = "bold 12px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("Recoger", 0, -25);
        context.restore();
    }

    destroy() {
        this.state = "destroyed";
        this.canvas.removeEventListener("pointerdown", this.onPointerDown);
        this.canvas.removeEventListener("pointermove", this.onPointerMove);
        this.canvas.removeEventListener("pointerup", this.onPointerUp);
        this.canvas.removeEventListener("pointercancel", this.onPointerCancel);
        this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
        window.removeEventListener("resize", this.resizeCanvas);
        window.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("blur", this.onWindowBlur);
        document.removeEventListener("visibilitychange", this.onVisibilityChange);
    }
}
