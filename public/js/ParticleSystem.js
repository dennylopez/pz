export class ParticleSystem {
    static MAX_PARTICLES = 150;

    constructor() {
        this.items = [];
        this.pool = [];
    }

    obtain() {
        if (this.items.length >= ParticleSystem.MAX_PARTICLES) {
            this.pool.push(this.items.shift());
        }
        const item = this.pool.pop() ?? {};
        this.items.push(item);
        return item;
    }

    burst(x, y, color, count = 10) {
        for (let index = 0; index < count; index += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 25 + Math.random() * 95;
            const item = this.obtain();
            item.kind = "particle";
            item.x = x;
            item.y = y;
            item.vx = Math.cos(angle) * speed;
            item.vy = Math.sin(angle) * speed - 20;
            item.life = 0.35 + Math.random() * 0.55;
            item.maxLife = 0.9;
            item.color = color;
            item.size = 2 + Math.random() * 4;
        }
    }

    burstDirectional(x, y, color, count = 8, direction = -1) {
        for (let index = 0; index < count; index += 1) {
            const speed = 35 + Math.random() * 110;
            const item = this.obtain();
            item.kind = "particle";
            item.x = x;
            item.y = y;
            item.vx = direction * speed * (0.55 + Math.random() * 0.45);
            item.vy = -25 - Math.random() * 95;
            item.life = 0.35 + Math.random() * 0.4;
            item.maxLife = 0.75;
            item.color = color;
            item.size = 2 + Math.random() * 4;
        }
    }

    addSprite(sprite, x, y, options = {}) {
        const item = this.obtain();
        item.kind = "sprite";
        item.sprite = sprite;
        item.x = x;
        item.y = y;
        item.vx = options.vx ?? -70;
        item.vy = options.vy ?? -150;
        item.gravity = options.gravity ?? 420;
        item.angle = options.angle ?? 0;
        item.spin = options.spin ?? -5;
        item.life = options.life ?? 1.5;
        item.maxLife = options.life ?? 1.5;
        item.groundY = options.groundY ?? y + 80;
        item.bounce = options.bounce ?? 0.32;
        item.bounces = options.bounces ?? 1;
        item.size = options.size ?? 30;
        item.color = options.color ?? "#8d9f80";
    }

    update(dt) {
        let nextIndex = 0;
        for (const item of this.items) {
            item.life -= dt;
            if (item.life <= 0) {
                this.pool.push(item);
                continue;
            }
            if (item.kind === "sprite") {
                item.vy += item.gravity * dt;
                item.x += item.vx * dt;
                item.y += item.vy * dt;
                item.angle += item.spin * dt;
                if (item.y >= item.groundY) {
                    item.y = item.groundY;
                    if (item.bounces > 0) {
                        item.vy = -Math.abs(item.vy) * item.bounce;
                        item.bounces -= 1;
                    } else {
                        item.vy = 0;
                        item.vx *= Math.max(0, 1 - dt * 5);
                        item.spin *= Math.max(0, 1 - dt * 5);
                    }
                }
            } else {
                item.x += item.vx * dt;
                item.y += item.vy * dt;
                item.vy += 90 * dt;
            }
            this.items[nextIndex] = item;
            nextIndex += 1;
        }
        this.items.length = nextIndex;
    }

    draw(context) {
        for (const item of this.items) {
            context.globalAlpha = Math.min(1, item.life / item.maxLife);
            if (item.kind === "sprite") {
                context.save();
                context.translate(item.x, item.y);
                context.rotate(item.angle);
                if (item.sprite?.width > 0 && item.sprite?.height > 0) {
                    context.drawImage(item.sprite, -item.size / 2, -item.size / 2, item.size, item.size);
                } else {
                    context.fillStyle = item.color;
                    context.fillRect(-item.size / 2, -item.size / 2, item.size, item.size);
                }
                context.restore();
                continue;
            }
            context.fillStyle = item.color;
            context.fillRect(item.x, item.y, item.size, item.size);
        }
        context.globalAlpha = 1;
    }
}
