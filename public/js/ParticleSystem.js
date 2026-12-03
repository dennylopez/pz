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

    burstDirectional(x, y, color, count = 8, direction = -1) {
        for (let index = 0; index < count; index += 1) {
            const speed = 35 + Math.random() * 110;
            this.items.push({
                x,
                y,
                vx: direction * speed * (0.55 + Math.random() * 0.45),
                vy: -25 - Math.random() * 95,
                life: 0.35 + Math.random() * 0.4,
                maxLife: 0.75,
                color,
                size: 2 + Math.random() * 4,
            });
        }
    }

    addSprite(sprite, x, y, options = {}) {
        this.items.push({
            kind: "sprite",
            sprite,
            x,
            y,
            vx: options.vx ?? -70,
            vy: options.vy ?? -150,
            gravity: options.gravity ?? 420,
            angle: options.angle ?? 0,
            spin: options.spin ?? -5,
            life: options.life ?? 1.5,
            maxLife: options.life ?? 1.5,
            groundY: options.groundY ?? y + 80,
            bounce: options.bounce ?? 0.32,
            bounces: options.bounces ?? 1,
            size: options.size ?? 30,
            color: options.color ?? "#8d9f80",
        });
    }

    update(dt) {
        for (const item of this.items) {
            item.life -= dt;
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
                continue;
            }
            item.x += item.vx * dt;
            item.y += item.vy * dt;
            item.vy += 90 * dt;
        }
        this.items = this.items.filter((item) => item.life > 0);
    }

    draw(context) {
        for (const item of this.items) {
            context.globalAlpha = Math.min(1, item.life / item.maxLife);
            if (item.kind === "sprite") {
                context.save();
                context.translate(item.x, item.y);
                context.rotate(item.angle);
                if (item.sprite?.complete && item.sprite.naturalWidth > 0) {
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
