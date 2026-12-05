import { BALANCE } from "./balance.js?v=1";

export class SunManager {
    constructor(onCollect, secondsPerDrop = BALANCE.economy.skySunIntervalByWorld[0], assets = null, grid = null) {
        this.onCollect = onCollect;
        this.secondsPerDrop = secondsPerDrop;
        this.assets = assets;
        this.grid = grid;
        this.timer = 3;
        this.suns = [];
    }

    addSun(x, y, falling = true, value = 25) {
        const targetY = Math.min(
            this.grid.rowGroundY(this.grid.rows - 1) - 8,
            y + (falling ? 100 + Math.random() * 90 : 56),
        );
        this.suns.push({
            x, y, startY: y, targetY, age: 0, value, falling, jumping: !falling,
            dead: false, phase: Math.random() * Math.PI * 2,
        });
    }

    update(dt) {
        if (this.secondsPerDrop > 0) {
            this.timer += dt;
            if (this.timer >= this.secondsPerDrop) {
                this.timer = 0;
                this.addSun(
                    this.grid.left + Math.random() * this.grid.width,
                    -12,
                    true,
                    BALANCE.economy.skySunValue,
                );
            }
        }
        for (const sun of this.suns) {
            sun.age += dt;
            if (sun.collecting) {
                sun.collectElapsed += dt;
                const progress = Math.min(1, sun.collectElapsed / sun.collectDuration);
                const inverse = 1 - progress;
                sun.x = inverse * inverse * sun.startX
                    + 2 * inverse * progress * sun.controlX
                    + progress * progress * sun.targetX;
                sun.y = inverse * inverse * sun.startY
                    + 2 * inverse * progress * sun.controlY
                    + progress * progress * sun.targetY;
                if (progress === 1) {
                    sun.dead = true;
                    this.onCollect(sun.value);
                }
                continue;
            }
            if (sun.falling && sun.y < sun.targetY) {
                sun.y = Math.min(sun.targetY, sun.y + 80 * dt);
            } else if (sun.jumping) {
                const progress = Math.min(1, sun.age / 0.55);
                sun.y = sun.startY + (sun.targetY - sun.startY) * progress - Math.sin(progress * Math.PI) * 34;
                if (progress === 1) sun.jumping = false;
            }
            if (sun.age >= 10) sun.dead = true;
        }
        this.suns = this.suns.filter((sun) => !sun.dead);
    }

    collectAt(x, y) {
        const sun = [...this.suns].reverse().find(
            (item) => !item.dead && !item.collecting
                && Math.hypot(item.x - x, item.y - y) < BALANCE.economy.sunCollectionRadius,
        );
        if (!sun) return false;
        sun.collecting = true;
        sun.collectElapsed = 0;
        sun.collectDuration = 0.48;
        sun.startX = sun.x;
        sun.startY = sun.y;
        sun.targetX = this.grid.left - 145;
        sun.targetY = 35;
        sun.controlX = (sun.startX + sun.targetX) / 2;
        sun.controlY = Math.min(sun.startY, sun.targetY) - 70;
        sun.falling = false;
        return true;
    }

    draw(context, time) {
        for (const sun of this.suns) {
            const pulse = 1 + Math.sin(time / 170 + sun.phase) * 0.08;
            const float = sun.collecting ? 0 : Math.sin(time / 330 + sun.phase) * 3;
            const sprite = this.assets?.get("sun.png");
            context.save();
            if (!sun.collecting && sun.age >= 8) {
                context.globalAlpha = 0.3 + Math.abs(Math.sin(sun.age * 11)) * 0.7;
            }
            context.translate(sun.x, sun.y + float);
            context.rotate(Math.sin(time / 430 + sun.phase) * 0.12);
            context.scale(pulse, pulse);
            if (sprite?.width > 0 && sprite?.height > 0) {
                context.drawImage(sprite, -20, -20, 40, 40);
                context.restore();
                continue;
            }
            context.fillStyle = "#ffcf3e";
            context.beginPath();
            context.arc(0, 0, 16, 0, Math.PI * 2);
            context.fill();
            context.fillStyle = "#fff8c4";
            context.font = "bold 11px system-ui";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText("+25", 0, 1);
            context.restore();
        }
    }
}
