export class Pea {
    constructor(x, y, row, frozen = false, damageBonus = false, slowBonus = false) {
        this.x = x;
        this.y = y;
        this.row = row;
        this.frozen = frozen;
        this.speed = 300;
        this.damage = damageBonus ? 27.5 : 25;
        this.slowBonus = slowBonus;
        this.dead = false;
    }

    update(dt, width) {
        this.x += this.speed * dt;
        if (this.x > width + 15) this.dead = true;
    }

    draw(context) {
        context.beginPath();
        context.fillStyle = this.frozen ? "#a8f3ff" : "#71d244";
        context.shadowColor = this.frozen ? "#63d9fa" : "#8df16a";
        context.shadowBlur = 7;
        context.arc(this.x, this.y, 7, 0, Math.PI * 2);
        context.fill();
        context.shadowBlur = 0;
    }
}
