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
    constructor(row, level, kind = "basic", speedMultiplier = 1, hpMultiplier = 1, assets = null, grid) {
        this.row = row;
        this.lane = row;
        this.kind = kind;
        this.assets = assets;
        this.grid = grid;
        this.x = grid.left + grid.width + 20;
        this.y = grid.rowCenterY(row, this.x);
        this.baseSpeed = kind === "gargantuar" ? 8
            : kind === "football" ? 20
            : kind === "balloon" ? 19
                : kind === "catapult" ? 12
                : kind === "miner" ? 24
                    : kind === "dolphin" ? 28
            : kind === "pole" ? 22
                : kind === "snorkel" ? 17 : 14 + Math.random() * 4;
        this.speed = this.baseSpeed * speedMultiplier * (1 + level * 0.0007);
        const health = kind === "gargantuar" ? 4200
            : kind === "football" ? 1400
            : kind === "balloon" ? 260
                : kind === "catapult" ? 1100
                : kind === "miner" ? 340
                    : kind === "bucket" ? 900
            : kind === "dolphin" ? 360
                : kind === "cone" ? 500
                    : kind === "pole" ? 380
                        : kind === "snorkel" ? 280 : 200;
        this.health = health * hpMultiplier;
        this.maxHealth = this.health;
        this.attack = kind === "gargantuar" ? 90
            : kind === "football" ? 50 : kind === "pole" ? 24 : 20;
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
        this.hitFlash = Math.max(0, this.hitFlash - dt);
        this.frozenFor = Math.max(0, this.frozenFor - dt);
        if (this.frozenFor === 0) this.status = "NORMAL";
        if (this.state === "EATING" && this.target && !this.target.dead) {
            this.attackTimer += dt * (this.frozenFor > 0 ? 0.5 : 1);
        } else {
            this.state = "WALKING";
            this.target = null;
            this.x -= this.speed * (this.frozenFor > 0 ? 0.5 : 1) * dt;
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
        const gait = this.state === "WALKING" ? Math.sin(time / 120 + this.row) : 0;
        const rotation = this.dead
            ? -0.75
            : this.state === "EATING"
                ? -0.07 + Math.sin(time / 75) * 0.045
                : gait * (3 * Math.PI / 180);
        const hipScale = this.state === "WALKING" ? 1 + Math.abs(gait) * 0.012 : 1;
        const spriteName = this.dead
            ? "zombie_body_collapse.png"
            : this.armLost
                ? "zombie_walk_arm_lost.png"
                : ZOMBIE_SPRITES[this.kind] ?? ZOMBIE_SPRITES.basic;
        const sprite = this.assets?.get(spriteName);
        const gargantuar = this.kind === "gargantuar";
        const spriteHeight = this.grid.cellHeight * (gargantuar ? 1.8 : 1.25);
        const spriteWidth = spriteHeight * (gargantuar ? 110 / 138 : 72 / 96);

        context.save();
        context.fillStyle = "rgb(40 43 31 / 18%)";
        context.beginPath();
        context.ellipse(this.x, groundY, 18, 5, 0, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = this.dead ? Math.max(0, 1 - this.dyingFor / 1.2) : 1;
        context.translate(this.x, groundY);
        context.rotate(rotation);
        context.scale(1, hipScale);
        if (sprite?.width > 0 && sprite?.height > 0) {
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
        } else {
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
