import { BALANCE } from "./balance.js?v=2";

const ZOMBIE_SPRITES = {
    basic: "zombie_basic.png",
    cone: "zombie_cone.png",
    bucket: "zombie_bucket.png",
    snorkel: "zombie_snorkel.png",
    dolphin: "zombie_dolphin_rider.png",
    miner: "zombie_miner.png",
    balloon: "balloon_zombie.png",
    gargantuar: "gargantuar.png",
    football: "football_zombie.png",
    catapult: "catapult_zombie.png",
};

export class Zombie {
    constructor(row, level, kind = "basic", speedMultiplier = 1, hpMultiplier = 1, assets = null, grid, speedRange = null) {
        this.row = row;
        this.lane = row;
        this.kind = kind;
        this.assets = assets;
        this.grid = grid;
        this.x = grid.left + grid.width + 20;
        this.y = grid.rowCenterY(row, this.x);
        const definition = BALANCE.zombies[kind] ?? BALANCE.zombies.basic;
        const speedMin = speedRange?.min ?? definition.speedMin;
        const speedMax = speedRange?.max ?? definition.speedMax;
        this.baseSpeed = speedMin + Math.random() * (speedMax - speedMin);
        this.speed = this.baseSpeed * (speedRange ? 1 : speedMultiplier);
        this.health = definition.health * hpMultiplier;
        this.maxHealth = this.health;
        this.attack = definition.damage;
        this.color = kind === "gargantuar" ? "#716d5f"
            : kind === "football" ? "#4c5a35"
            : kind === "bucket" ? "#aeb6bd" : kind === "cone" ? "#ee8d31" : "#8d9f80";
        this.frozenFor = 0;
        this.status = "NORMAL";
        this.hitFlash = 0;
        this.attackTimer = 0;
        this.target = null;
        this.state = "WALKING";
        this.dead = false;
        this.dyingFor = 0;
        this.armLost = false;
        this.pendingArm = false;
        this.pendingHead = false;
        this.jumped = false;
        this.walkDistance = 0;
        this.animationTime = 0;
    }

    get hp() {
        return this.health;
    }

    set hp(value) {
        this.health = value;
    }

    takeDamage(amount, frozen = false, slowBonus = false) {
        if (this.dead || amount <= 0) return;
        this.health = Math.max(0, this.health - amount);
        this.hitFlash = 0.08;
        if (frozen) {
            this.frozenFor = Math.max(this.frozenFor, 5);
            this.status = "FROZEN";
        }
        if (!this.armLost && this.health <= this.maxHealth * 0.5) {
            this.armLost = true;
            this.pendingArm = true;
        }
        if (this.health === 0) {
            this.dead = true;
            this.state = "COLLAPSING";
            this.dyingFor = 0;
            this.pendingHead = true;
        }
    }

    update(dt, game) {
        if (this.pendingArm && game?.particles) {
            game.particles.addSprite(
                this.assets?.get("zombie_falling_arm.png"),
                this.x - 8,
                this.y - 12,
                {
                    vx: -100,
                    vy: -175,
                    gravity: 430,
                    spin: -7,
                    groundY: this.grid.rowGroundY(this.row, this.x) - 5,
                    size: 28,
                    color: this.color,
                },
            );
            this.pendingArm = false;
        }
        if (this.pendingHead && game?.particles) {
            game.particles.addSprite(
                this.assets?.get("zombie_head_lost.png"),
                this.x,
                this.y - 55,
                {
                    vx: -75,
                    vy: -205,
                    gravity: 420,
                    spin: -9,
                    groundY: this.grid.rowGroundY(this.row, this.x) - 5,
                    life: 1.8,
                    size: 30,
                    color: this.color,
                },
            );
            this.pendingHead = false;
        }

        if (this.dead) {
            this.dyingFor += dt;
            return;
        }
        this.animationTime += dt;
        this.hitFlash = Math.max(0, this.hitFlash - dt);
        this.frozenFor = Math.max(0, this.frozenFor - dt);
        if (this.frozenFor === 0) this.status = "NORMAL";
        if (this.state === "EATING" && this.target && !this.target.dead) {
            this.attackTimer += dt * (this.frozenFor > 0 ? 0.5 : 1);
        } else {
            this.state = "WALKING";
            this.target = null;
            const distance = this.speed * (this.frozenFor > 0 ? 0.5 : 1) * dt;
            this.x -= distance;
            this.walkDistance += distance;
            this.y = this.grid.rowCenterY(this.row, this.x);
        }
    }

    drawFallback(context) {
        context.fillStyle = this.color;
        context.beginPath();
        context.ellipse(0, -48, 15, 23, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#d6c6a9";
        context.beginPath();
        context.arc(2, -76, 13, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#24271e";
        context.fillRect(-7, -79, 3, 3);
        context.fillRect(4, -79, 3, 3);
        context.strokeStyle = "#4d483b";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(-2, -70);
        context.lineTo(6, -69);
        context.stroke();
        if (this.kind === "cone") {
            context.fillStyle = "#ef8732";
            context.beginPath();
            context.moveTo(-9, -85);
            context.lineTo(10, -85);
            context.lineTo(2, -104);
            context.closePath();
            context.fill();
        } else if (this.kind === "bucket") {
            context.fillStyle = "#b8c2c7";
            context.fillRect(-11, -93, 24, 13);
            context.fillStyle = "#71818a";
            context.fillRect(-11, -93, 24, 3);
        } else if (this.kind === "pole" && !this.jumped) {
            context.strokeStyle = "#653c24";
            context.lineWidth = 4;
            context.beginPath();
            context.moveTo(-13, -48);
            context.lineTo(25, -83);
            context.stroke();
        }
    }

    draw(context, time) {
        if (this.dead && this.dyingFor >= 1.2) return;
        const groundY = this.grid.rowGroundY(this.row, this.x) - 4;
        const hasWalkStrip = !this.dead && ["basic", "cone", "bucket"].includes(this.kind);
        const gaitCycle = Math.max(1, this.grid.cellWidth * 0.6);
        const gait = this.state === "WALKING"
            ? hasWalkStrip ? Math.sin(this.walkDistance / gaitCycle * Math.PI * 2) : Math.sin(time / 120 + this.row)
            : 0;
        const rotation = this.dead
            ? -0.75
            : this.state === "EATING"
                ? -0.07 + Math.sin(hasWalkStrip ? this.animationTime * 8 : time / 75) * (hasWalkStrip ? 0.025 : 0.045)
                : gait * (1.5 * Math.PI / 180);
        const hipScale = this.state === "WALKING" ? 1 + Math.abs(gait) * (hasWalkStrip ? 0.005 : 0.012) : 1;
        const spriteName = this.dead
            ? "zombie_body_collapse.png"
            : this.armLost && !["basic", "cone", "bucket"].includes(this.kind)
                ? "zombie_walk_arm_lost.png"
                : ZOMBIE_SPRITES[this.kind] ?? ZOMBIE_SPRITES.basic;
        const sprite = this.assets?.get(spriteName);
        const gargantuar = this.kind === "gargantuar";
        const usesWalkSheet = hasWalkStrip && !gargantuar;
        const spriteKey = usesWalkSheet
            ? this.state === "EATING" ? "zombie_eat"
                : this.kind === "cone" && !this.armLost ? "zombie_cone_walk"
                    : this.kind === "bucket" && !this.armLost ? "zombie_bucket_walk" : "zombie_walk"
            : null;
        const spriteSheet = this.assets?.spriteSheet;
        const spriteHeight = this.grid.cellHeight * (gargantuar ? 1.8 : spriteKey ? 1.35 : 1.25);
        const spriteWidth = spriteHeight * (spriteKey ? 1 : gargantuar ? 110 / 138 : 72 / 96);

        context.save();
        context.fillStyle = "rgb(40 43 31 / 18%)";
        context.beginPath();
        context.ellipse(this.x, groundY, 18, 5, 0, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = this.dead ? Math.max(0, 1 - this.dyingFor / 1.2) : 1;
        context.translate(this.x, groundY);
        context.rotate(rotation);
        context.scale(1, hipScale);
        const frameIndex = this.state === "EATING"
            ? Math.floor(this.animationTime * 8) % 4
            : Math.floor(this.walkDistance / gaitCycle * 4) % 4;
        const sheetDrawn = spriteKey && spriteSheet?.draw(
            context,
            spriteKey,
            frameIndex,
            0,
            0,
            spriteHeight,
        );
        if (!sheetDrawn && sprite?.width > 0 && sprite?.height > 0) {
            const spriteX = -spriteWidth / 2;
            const spriteY = -spriteHeight;
            context.drawImage(sprite, spriteX, spriteY, spriteWidth, spriteHeight);
            if (this.hitFlash > 0) {
                const silhouette = this.assets?.getSilhouette(spriteName);
                if (silhouette?.width > 0 && silhouette?.height > 0) {
                    context.globalAlpha *= Math.min(1, this.hitFlash / 0.08);
                    context.drawImage(silhouette, spriteX, spriteY, spriteWidth, spriteHeight);
                    context.globalAlpha = this.dead ? Math.max(0, 1 - this.dyingFor / 1.2) : 1;
                }
            }
        } else if (!sheetDrawn) {
            context.scale(this.grid.cellHeight / 80, this.grid.cellHeight / 80);
            this.drawFallback(context);
        }
        if (this.frozenFor > 0 && !this.dead) {
            context.fillStyle = "rgb(95 205 255 / 28%)";
            context.beginPath();
            context.ellipse(0, -this.grid.cellHeight * 0.49, this.grid.cellHeight * 0.3, this.grid.cellHeight * 0.45, 0, 0, Math.PI * 2);
            context.fill();
        }
        if (!this.dead && this.health < this.maxHealth) {
            const barWidth = spriteWidth * 0.42;
            context.fillStyle = "#572c27";
            context.fillRect(-barWidth / 2, -spriteHeight - 5, barWidth, 4);
            context.fillStyle = "#b6de46";
            context.fillRect(-barWidth / 2, -spriteHeight - 5, barWidth * Math.max(0, this.health / this.maxHealth), 4);
        }
        context.restore();
    }
}
