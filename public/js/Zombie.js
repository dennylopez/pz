export class Zombie {
    constructor(row, level, kind = "basic", speedMultiplier = 1, hpMultiplier = 1) {
        this.row = row;
        this.kind = kind;
        this.x = 810 + Math.random() * 20;
        this.y = row * 100 + 51;
        this.baseSpeed = kind === "pole" ? 22 : 14 + Math.random() * 4;
        this.speed = this.baseSpeed * speedMultiplier * (1 + level * 0.0007);
        const health = kind === "bucket" ? 900 : kind === "cone" ? 500 : kind === "pole" ? 380 : 200;
        this.health = health * hpMultiplier;
        this.maxHealth = this.health;
        this.attack = kind === "pole" ? 24 : 20;
        this.color = kind === "bucket" ? "#aeb6bd" : kind === "cone" ? "#ee8d31" : "#8d9f80";
        this.frozenFor = 0;
        this.attackTimer = 0;
        this.target = null;
        this.state = "walk";
        this.dead = false;
        this.dyingFor = 0;
        this.jumped = false;
    }

    takeDamage(amount, frozen = false, slowBonus = false) {
        this.health -= amount;
        if (frozen) this.frozenFor = Math.max(this.frozenFor, slowBonus ? 4.5 : 3.2);
        if (this.health <= 0) {
            this.dead = true;
            this.state = "die";
        }
    }

    update(dt) {
        if (this.dead) {
            this.dyingFor += dt;
            return;
        }
        this.frozenFor = Math.max(0, this.frozenFor - dt);
        if (this.state === "eat" && this.target && !this.target.dead) {
            this.attackTimer += dt * (this.frozenFor > 0 ? 0.5 : 1);
        } else {
            this.state = "walk";
            this.target = null;
            this.x -= this.speed * (this.frozenFor > 0 ? 0.5 : 1) * dt;
        }
    }

    draw(context, time) {
        if (this.dyingFor > 0.55) return;
        const stride = this.state === "walk" ? Math.sin(time / 120 + this.row) * 2 : 0;
        context.save();
        context.translate(this.x, this.y + stride);
        context.fillStyle = "rgb(40 43 31 / 18%)";
        context.beginPath();
        context.ellipse(0, 26, 17, 5, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = this.color;
        context.beginPath();
        context.ellipse(0, 3, 15, 23, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#d6c6a9";
        context.beginPath();
        context.arc(2, -17, 13, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#24271e";
        context.fillRect(-7, -20, 3, 3);
        context.fillRect(4, -20, 3, 3);
        context.strokeStyle = "#4d483b";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(-2, -11);
        context.lineTo(6, -10);
        context.stroke();
        if (this.kind === "cone") {
            context.fillStyle = "#ef8732";
            context.beginPath();
            context.moveTo(-9, -26);
            context.lineTo(10, -26);
            context.lineTo(2, -45);
            context.closePath();
            context.fill();
        } else if (this.kind === "bucket") {
            context.fillStyle = "#b8c2c7";
            context.fillRect(-11, -34, 24, 13);
            context.fillStyle = "#71818a";
            context.fillRect(-11, -34, 24, 3);
        } else if (this.kind === "pole" && !this.jumped) {
            context.strokeStyle = "#653c24";
            context.lineWidth = 4;
            context.beginPath();
            context.moveTo(-13, 0);
            context.lineTo(25, -35);
            context.stroke();
        }
        if (this.frozenFor > 0) {
            context.strokeStyle = "rgb(114 229 255 / 75%)";
            context.lineWidth = 3;
            context.beginPath();
            context.arc(0, 0, 21, 0, Math.PI * 2);
            context.stroke();
        }
        if (this.health < this.maxHealth) {
            context.fillStyle = "#572c27";
            context.fillRect(-15, -47, 30, 4);
            context.fillStyle = "#b6de46";
            context.fillRect(-15, -47, 30 * Math.max(0, this.health / this.maxHealth), 4);
        }
        context.restore();
    }
}
