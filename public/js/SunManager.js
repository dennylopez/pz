export class SunManager {
    constructor(onCollect, secondsPerDrop = 8) {
        this.onCollect = onCollect;
        this.secondsPerDrop = secondsPerDrop;
        this.timer = 3;
        this.suns = [];
    }

    addSun(x, y, falling = true) {
        this.suns.push({
            x, y, startY: y, targetY: Math.min(430, y + 100 + Math.random() * 90),
            age: 0, value: 25, falling, dead: false,
        });
    }

    update(dt) {
        this.timer += dt;
        if (this.timer >= this.secondsPerDrop) {
            this.timer = 0;
            this.addSun(110 + Math.random() * 640, -12);
        }
        for (const sun of this.suns) {
            sun.age += dt;
            if (sun.collecting) {
                sun.collectAge += dt;
                sun.x += (765 - sun.x) * Math.min(1, dt * 7);
                sun.y += (24 - sun.y) * Math.min(1, dt * 7);
                if (sun.collectAge >= 0.38) {
                    sun.dead = true;
                    this.onCollect(sun.value);
                }
                continue;
            }
            if (sun.falling && sun.y < sun.targetY) {
                sun.y = Math.min(sun.targetY, sun.y + 80 * dt);
            }
            if (sun.age > 12) sun.dead = true;
        }
        this.suns = this.suns.filter((sun) => !sun.dead);
    }

    collectAt(x, y) {
        const sun = [...this.suns].reverse().find(
            (item) => !item.dead && !item.collecting && Math.hypot(item.x - x, item.y - y) < 26,
        );
        if (!sun) return false;
        sun.collecting = true;
        sun.collectAge = 0;
        sun.falling = false;
        return true;
    }

    draw(context, time) {
        for (const sun of this.suns) {
            const pulse = 1 + Math.sin(time / 170) * 0.08;
            context.save();
            context.translate(sun.x, sun.y);
            context.scale(pulse, pulse);
            context.fillStyle = "#ffcf3e";
            context.shadowColor = "#fff189";
            context.shadowBlur = 13;
            context.beginPath();
            context.arc(0, 0, 16, 0, Math.PI * 2);
            context.fill();
            context.shadowBlur = 0;
            context.fillStyle = "#fff8c4";
            context.font = "bold 11px system-ui";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText("+25", 0, 1);
            context.restore();
        }
    }
}
