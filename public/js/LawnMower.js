export class LawnMower {
    constructor(row) {
        this.row = row;
        this.x = 55;
        this.y = row * 100 + 52;
        this.active = false;
        this.used = false;
        this.speed = 470;
    }

    trigger() {
        if (this.used) return false;
        this.active = true;
        this.used = true;
        return true;
    }

    update(dt, zombies, sound, onKill) {
        if (!this.active) return;
        this.x += this.speed * dt;
        for (const zombie of zombies) {
            if (!zombie.dead && zombie.row === this.row && Math.abs(zombie.x - this.x) < 34) {
                zombie.takeDamage(zombie.maxHealth + 1);
                onKill();
                sound.playPop();
            }
        }
        if (this.x > 850) this.active = false;
    }

    draw(context) {
        if (!this.active && this.used) return;
        context.font = "30px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("🚜", this.x, this.y + 4);
    }
}
