import { BALANCE } from "./balance.js?v=2";

export class Plant {
    static SPRITE_SHEETS = Object.freeze({
        peashooter: "peashooter",
        cabbagepult: "cabbage_pult",
        cornpult: "corn_pult",
        melonpult: "melon_pult",
        wallnut: "wallnut",
        potato: "potato_mine",
        chomper: "chomper",
        cherrybomb: "cherry_bomb",
        lilypad: "lily_pad",
        flowerpot: "flower_pot",
    });

    static TYPES = {
        sunflower: { name: "Girasol", icon: "🌻", asset: "sunflower.png", ...BALANCE.plants.sunflower, color: "#f5c84c" },
        sunshroom: { name: "Seta Solar", icon: "🍄", asset: "sun_shroom.png", ...BALANCE.plants.sunshroom, color: "#a784bd" },
        peashooter: { name: "Lanzaguisantes", icon: "🌱", asset: "peashooter.png", ...BALANCE.plants.peashooter, color: "#57a64b" },
        gatlingpea: { name: "Guisantralladora", icon: "🌿", asset: "gatling_pea.png", ...BALANCE.plants.gatlingpea, color: "#478c3b" },
        lilypad: { name: "Nenúfar", icon: "🪷", asset: "lily_pad.png", ...BALANCE.plants.lilypad, color: "#66a84d" },
        flowerpot: { name: "Maceta", icon: "🪴", asset: "flower_pot.png", ...BALANCE.plants.flowerpot, color: "#a87043" },
        wallnut: { name: "Nuez", icon: "🥔", asset: "wallnut.png", ...BALANCE.plants.wallnut, color: "#9b6844" },
        potato: { name: "Papapum", icon: "🥔", asset: "potato_mine.png", ...BALANCE.plants.potato, color: "#c69054" },
        snowpea: { name: "Hielo", icon: "❄️", asset: "snow_pea.png", ...BALANCE.plants.snowpea, color: "#63c9e8" },
        puffshroom: { name: "Seta", icon: "🍄", asset: "puff_shroom.png", ...BALANCE.plants.puffshroom, color: "#a784bd" },
        repeater: { name: "Repetidora", icon: "🌱", asset: "repeater.png", ...BALANCE.plants.repeater, color: "#478c3b" },
        cabbagepult: { name: "Coltapulta", icon: "🥬", asset: "cabbage_pult.png", ...BALANCE.plants.cabbagepult, color: "#6da34b" },
        cornpult: { name: "Maíz-pulta", icon: "🌽", asset: "corn_pult.png", ...BALANCE.plants.cornpult, color: "#e5bd45" },
        melonpult: { name: "Melonpulta", icon: "🍉", asset: "melon_pult.png", ...BALANCE.plants.melonpult, color: "#4b9d4e" },
        chomper: { name: "Carnívora", icon: "🪴", asset: "chomper.png", ...BALANCE.plants.chomper, color: "#8a4baf" },
        cherrybomb: { name: "Cereza", icon: "🍒", asset: "cherry_bomb.png", ...BALANCE.plants.cherrybomb, color: "#c92a2a" }
    };

    constructor(type, row, column, grid, upgrades = [], assets = null) {
        const definition = Plant.TYPES[type];
        if (!definition) throw new Error(`Tipo de planta desconocido: ${type}`);
        this.type = type;
        this.definition = definition;
        this.row = row;
        this.lane = row;
        this.column = column;
        this.grid = grid;
        this.assets = assets;
        this.health = definition.health * (type === "wallnut" && upgrades.includes("wallnut_health") ? 1.2 : 1);
        this.maxHealth = this.health;
        this.age = 0;
        this.placementTime = 0.28;
        this.biteShake = 0;
        this.cooldown = Math.random() * 0.3;
        this.armed = false;
        this.dead = false;
        this.mineFuse = 0;
        this.position = grid.cellCenter(row, column);
        this.x = this.position.x;
        this.y = this.position.y;
        this.state = "IDLE";
        this.stateTime = 0;
        this.animationTime = 0;
        this.alertIntensity = 0;
        this.chargeProgress = 0;
        this.nextBlinkAt = 3 + Math.random() * 2;
        this.blinkUntil = 0;
    }

    setState(state) {
        if (this.state !== state) {
            this.state = state;
            this.stateTime = 0;
        }
    }

    update(dt, game) {
        this.age += dt;
        this.placementTime = Math.max(0, this.placementTime - dt);
        this.biteShake = Math.max(0, this.biteShake - dt);
        this.animationTime += dt;
        this.stateTime += dt;
        if (this.animationTime >= this.nextBlinkAt) {
            this.blinkUntil = this.animationTime + 0.18;
            this.nextBlinkAt = this.animationTime + 3 + Math.random() * 2;
        }

        const zombies = game?.zombies ?? [];
        const zombieInLane = zombies.some((zombie) =>
            (zombie.lane ?? zombie.row) === this.lane
            && zombie.x >= this.x
            && (zombie.hp ?? zombie.health ?? 0) > 0
            && !zombie.dead,
        );
        const targetAlert = zombieInLane ? 1 : 0;
        this.alertIntensity += (targetAlert - this.alertIntensity) * Math.min(1, dt * 6);

        if (this.type === "sunflower" || this.type === "sunshroom") {
            this.cooldown += dt;
            const productionInterval = this.definition.productionInterval;
            if (this.cooldown >= productionInterval) {
                this.cooldown -= productionInterval;
                game?.sunManager?.addSun(this.x, this.y - 20, false, this.definition.productionValue);
            }
            this.setState(zombieInLane ? "ALERT" : "IDLE");
        } else if (this.type === "chomper") {
            this.cooldown = Math.max(0, this.cooldown - dt);
            this.setState(this.cooldown > 0 ? "DIGESTING" : zombieInLane ? "ALERT" : "IDLE");
        } else if (["peashooter", "gatlingpea", "puffshroom", "snowpea", "repeater", "cabbagepult", "cornpult", "melonpult"].includes(this.type)) {
            const releaseDuration = 0.07;
            const recoilDuration = 0.15;
            const attackInterval = this.definition.attackInterval;
            const chargeDuration = 0.2;

            if (zombieInLane) this.cooldown += dt;

            if (this.state === "ATTACK_RELEASE") {
                if (this.stateTime >= releaseDuration) {
                    this.setState("ATTACK_RECOIL");
                    if (["cabbagepult", "cornpult", "melonpult"].includes(this.type)) this.fireShot(game);
                }
            } else if (this.state === "ATTACK_RECOIL") {
                if (this.stateTime >= recoilDuration) {
                    if (!zombieInLane) this.cooldown = 0;
                    this.setState(zombieInLane ? "ALERT" : "IDLE");
                }
            } else if (!zombieInLane) {
                this.cooldown = 0;
                this.chargeProgress = 0;
                this.setState("IDLE");
            } else if (this.cooldown >= attackInterval) {
                this.cooldown = 0;
                this.chargeProgress = 1;
                this.setState("ATTACK_RELEASE");
                if (!["cabbagepult", "cornpult", "melonpult"].includes(this.type)) this.fireShot(game);
            } else if (this.cooldown >= attackInterval - chargeDuration) {
                this.chargeProgress = (this.cooldown - (attackInterval - chargeDuration)) / chargeDuration;
                this.setState("ATTACK_CHARGING");
            } else {
                this.chargeProgress = 0;
                this.setState("ALERT");
            }
        } else {
            this.setState(zombieInLane ? "ALERT" : "IDLE");
        }

        if (this.type === "potato" && !this.armed && this.age >= this.definition.armTime) {
            this.armed = true;
        }
    }

    fireShot(game) {
        if (!game?.peas || !game.PeaClass) return;
        const catapult = ["cabbagepult", "cornpult", "melonpult"].includes(this.type);
        const target = catapult
            ? game.zombies
                .filter((zombie) => (zombie.lane ?? zombie.row) === this.lane && zombie.x >= this.x && !zombie.dead)
                .sort((a, b) => a.x - b.x)[0]
            : null;
        const trajectory = {
            worldIndex: game.level?.world_index ?? 0,
            ...(this.type === "puffshroom" ? { maxDistance: 180 } : {}),
            ...(catapult
                ? { targetX: Math.max(this.x + 80, target?.x ?? this.x + 280), arcHeight: 110, type: this.type }
                : {}),
        };
        const shotCount = this.type === "gatlingpea" ? 4 : this.type === "repeater" ? 2 : 1;
        for (let shot = 0; shot < shotCount; shot += 1) {
            game.peas.push(new game.PeaClass(
                this.x + 22,
                this.y - 8,
                this.lane,
                this.type === "snowpea",
                game.upgrades?.includes("pea_damage") ?? false,
                game.upgrades?.includes("slow_bonus") ?? false,
                this.assets,
                {
                    ...trajectory,
                    damage: BALANCE.plants[this.type].damage,
                    delaySeconds: shot * 0.12,
                },
            ));
        }
        game.sound?.playShot(this.type === "snowpea");
    }

    draw(context, time) {
        context.save();
        const cellWidth = this.grid?.cellWidth ?? 80;
        const baseX = this.x + (this.biteShake > 0 ? Math.sin(this.animationTime * 58) * 2.5 : 0);
        const baseY = this.grid.rowGroundY(this.row, this.x) - 4;

        context.fillStyle = "rgba(15, 30, 10, 0.25)";
        context.beginPath();
        context.ellipse(baseX, baseY, cellWidth * 0.31, 8, 0, 0, Math.PI * 2);
        context.fill();

        let scaleX = 1;
        let scaleY = 1;
        let rotation = 0;

        if (this.type === "sunflower" || this.type === "sunshroom") {
            const breathe = Math.sin(time / 280 + this.column);
            scaleY = 1 + breathe * 0.05;
            scaleX = 1 - breathe * 0.03;
            rotation = Math.sin(time / 450 + this.row) * (Math.PI / 180);
        } else if (this.type === "wallnut") {
            const heavyBob = Math.sin(time / 500 + this.column);
            scaleY = 1 + heavyBob * 0.03;
            scaleX = 1 - heavyBob * 0.02;
            rotation = Math.sin(time / 700) * (Math.PI / 180);
        } else {
            const breathing = Math.sin(time / 260 + this.column);
            scaleY = 1 + breathing * 0.012;
            scaleX = 1 - breathing * 0.007;
            rotation = Math.sin(time / 420 + this.row) * (Math.PI / 180) * 0.5;
            const alertMotion = this.alertIntensity;
            rotation += alertMotion * ((2 * Math.PI / 180) + Math.sin(time / 120) * 0.004);
            scaleX += alertMotion * 0.008;
            scaleY -= alertMotion * 0.005;
            if (this.state === "ATTACK_CHARGING") {
                const charge = Math.max(0, Math.min(1, this.chargeProgress));
                scaleX = 1 + 0.06 * charge;
                scaleY = 1 - 0.045 * charge;
                rotation = -0.02 * charge;
            } else if (this.state === "ATTACK_RELEASE") {
                const release = Math.max(0, Math.min(1, this.stateTime / 0.07));
                scaleX = 1.11 - 0.07 * release;
                scaleY = 0.92 + 0.065 * release;
                rotation = 0.06 * (1 - release);
            } else if (this.state === "ATTACK_RECOIL") {
                const rebound = Math.cos(this.stateTime * 42) * Math.exp(-this.stateTime * 11);
                scaleX = 1 + 0.05 * rebound;
                scaleY = 1 - 0.04 * rebound;
                rotation = 0.025 * rebound;
            }
        }
        if (this.placementTime > 0) {
            const progress = 1 - this.placementTime / 0.28;
            const bounce = Math.sin(progress * Math.PI) * 0.18;
            scaleX *= 1 - bounce * 0.28;
            scaleY *= 1 + bounce;
        }

        context.translate(baseX, baseY);
        context.rotate(rotation);
        context.scale(scaleX, scaleY);

        const normalSprite = this.definition.asset ? this.assets?.get(this.definition.asset) : null;
        const poseSprite = this.type === "peashooter"
            && ["ATTACK_CHARGING", "ATTACK_RELEASE"].includes(this.state)
            ? this.assets?.get("peashooter_shoot.png")
            : null;
        const sprite = poseSprite ?? normalSprite;
        const renderHeight = this.grid.cellHeight * 0.95;
        const renderWidth = renderHeight;
        const sheetKey = Plant.SPRITE_SHEETS[this.type];
        const spriteSheet = this.assets?.spriteSheet;
        let frameIndex = 0;
        if (this.type === "peashooter") {
            frameIndex = this.state === "ATTACK_CHARGING" ? 2
                : this.state === "ATTACK_RELEASE" || this.state === "ATTACK_RECOIL" ? 3
                    : this.state === "ALERT" ? 1 : 0;
        } else if (["cabbagepult", "cornpult", "melonpult"].includes(this.type)) {
            frameIndex = this.state === "ATTACK_CHARGING" ? 1
                : this.state === "ATTACK_RELEASE" ? 2
                    : this.state === "ATTACK_RECOIL" ? 3 : 0;
        } else if (this.type === "wallnut") {
            const healthRatio = this.health / this.maxHealth;
            frameIndex = healthRatio > 0.66 ? (this.animationTime < this.blinkUntil ? 1 : 0)
                : healthRatio >= 0.33 ? 2 : 3;
        } else if (this.type === "potato") {
            frameIndex = this.armed ? 3 : Math.min(2, Math.floor(this.age / this.definition.armTime * 3));
        } else if (this.type === "chomper") {
            frameIndex = this.state === "DIGESTING" ? 2 + Math.floor(this.animationTime * 3) % 2
                : this.state === "ALERT" ? 1 : 0;
        } else if (this.type === "cherrybomb") {
            frameIndex = Math.min(3, Math.floor(this.age / this.definition.fuseTime * 4));
        } else if (this.type === "lilypad" || this.type === "flowerpot") {
            const loop = [0, 1, 2, 1];
            frameIndex = this.animationTime < this.blinkUntil ? 3 : loop[Math.floor(this.animationTime / 0.4) % loop.length];
        }

        context.globalAlpha = (this.type === "potato" && !this.armed) ? 0.65 : 1.0;
        const drawn = sheetKey && spriteSheet?.draw(
            context,
            sheetKey,
            frameIndex,
            0,
            0,
            cellWidth * 1.1,
        );
        if (!drawn && sprite?.width > 0 && sprite?.height > 0) {
            context.drawImage(sprite, -renderWidth / 2, -renderHeight, renderWidth, renderHeight);
        } else if (!drawn) {
            context.font = "38px system-ui, sans-serif";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(this.definition.icon, 0, -renderHeight / 2);
        }
        context.globalAlpha = 1.0;

        if (this.state === "ATTACK_CHARGING" && this.type === "peashooter") {
            const cheekSize = 4 + this.chargeProgress * 3;
            context.fillStyle = "#82cf55";
            context.beginPath();
            context.ellipse(20, -48, cheekSize, cheekSize * 0.8, 0, 0, Math.PI * 2);
            context.fill();
        }

        if (this.health < this.maxHealth * 0.75) {
            const barWidth = 36;
            context.fillStyle = "#512f26";
            context.fillRect(-barWidth / 2, -renderHeight - 8, barWidth, 5);
            context.fillStyle = "#78c64c";
            context.fillRect(-barWidth / 2, -renderHeight - 8, barWidth * Math.max(0, this.health / this.maxHealth), 5);
        }

        // 5. Detalles de Nuez rota o Papapum armándose
        if (this.type === "wallnut" && this.health < this.maxHealth * 0.66) {
            context.strokeStyle = "#573b2b";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(-6, -42);
            context.lineTo(2, -30);
            context.lineTo(-2, -20);
            if (this.health < this.maxHealth * 0.33) {
                context.moveTo(8, -38);
                context.lineTo(3, -28);
                context.lineTo(10, -18);
            }
            context.stroke();
        }

        if (this.type === "potato" && !this.armed) {
            context.fillStyle = "#fff8d8";
            context.font = "bold 10px system-ui";
            context.textAlign = "center";
            context.fillText("armándose", 0, 5);
        }

        context.restore();
    }
}
