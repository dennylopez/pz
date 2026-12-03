export class Pea {
    constructor(x, y, row, frozen = false, damageBonus = false, slowBonus = false, assets = null, trajectory = null) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.row = row;
        this.assets = assets;
        this.frozen = frozen;
        this.speed = 300;
        this.damage = damageBonus ? 30 : 25;
        this.slowBonus = slowBonus;
        this.dead = false;
        this.age = 0;
        this.targetX = trajectory?.targetX ?? x + 280;
        this.arcHeight = trajectory?.arcHeight ?? 0;
        this.projectileType = trajectory?.type ?? null;
        this.worldIndex = trajectory?.worldIndex ?? 0;
        this.delayRemaining = trajectory?.delaySeconds ?? 0;
        this.maxDistance = trajectory?.maxDistance ?? Infinity;
    }

    update(dt, width) {
        let movementDt = dt;
        if (this.delayRemaining > 0) {
            if (dt <= this.delayRemaining) {
                this.delayRemaining -= dt;
                return;
            }
            movementDt -= this.delayRemaining;
            this.delayRemaining = 0;
        }
        this.age += movementDt;
        this.x += this.speed * movementDt;
        if (this.arcHeight > 0) {
            const progress = Math.max(0, Math.min(1, (this.x - this.startX) / (this.targetX - this.startX)));
            this.y = this.startY - Math.sin(Math.PI * progress) * this.arcHeight;
        } else if (this.worldIndex === 4 && this.y >= 480 - (this.x - 80) * 0.5) {
            this.dead = true;
            return;
        }
        if (this.x - this.startX > this.maxDistance || this.x > width + 15) this.dead = true;
    }

    draw(context) {
        if (this.projectileType) {
            const color = this.projectileType === "cornpult" ? "#f5cf48"
                : this.projectileType === "melonpult" ? "#329957" : "#7abf4b";
            context.save();
            context.translate(this.x, this.y);
            context.rotate(this.age * 3);
            context.fillStyle = color;
            context.shadowColor = color;
            context.shadowBlur = 6;
            context.beginPath();
            context.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2);
            context.fill();
            context.restore();
            return;
        }
        const sprite = this.assets?.get("pea_projectile.png");
        if (sprite?.complete && sprite.naturalWidth > 0) {
            context.save();
            context.translate(this.x, this.y);
            context.rotate(this.age * 4);
            context.drawImage(sprite, -10, -10, 20, 20);
            context.restore();
            return;
        }
        context.beginPath();
        context.fillStyle = this.frozen ? "#a8f3ff" : "#71d244";
        context.shadowColor = this.frozen ? "#63d9fa" : "#8df16a";
        context.shadowBlur = 7;
        context.arc(this.x, this.y, 7, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
    }
}
