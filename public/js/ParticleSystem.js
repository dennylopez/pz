export class ParticleSystem {
    constructor() {
        this.items = [];
    }

    burst(x, y, color, count = 10) {
        for (let index = 0; index < count; index += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 25 + Math.random() * 95;
            this.items.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 20,
                life: 0.35 + Math.random() * 0.55,
                maxLife: 0.9,
                color,
                size: 2 + Math.random() * 4,
            });
        }
    }

    update(dt) {
        for (const item of this.items) {
            item.life -= dt;
            item.x += item.vx * dt;
            item.y += item.vy * dt;
            item.vy += 90 * dt;
        }
        this.items = this.items.filter((item) => item.life > 0);
    }

    draw(context) {
        for (const item of this.items) {
            context.globalAlpha = Math.min(1, item.life / item.maxLife);
            context.fillStyle = item.color;
            context.fillRect(item.x, item.y, item.size, item.size);
        }
        context.globalAlpha = 1;
    }
}
