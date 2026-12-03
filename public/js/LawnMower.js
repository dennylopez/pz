export class LawnMower {
    constructor(row, laneHeight = 100, assets = null, charges = 1) {
        this.row = row;
        this.assets = assets;
        this.charges = charges;
        this.golden = charges > 1;
        this.x = 55;
        this.y = row * laneHeight + laneHeight * 0.52;
        this.active = false;
        this.used = false;
        this.speed = 470;
        this.smokeTimer = 0;
    }

    trigger() {
        if (this.used || this.charges < 1) return false;
        this.charges -= 1;
        this.active = true;
        this.used = true;
        return true;
    }

    update(dt, zombies, sound, onKill, particles) {
        if (!this.active) return;
        this.x += this.speed * dt;
        this.smokeTimer -= dt;
        if (this.smokeTimer <= 0) {
            particles?.burst(this.x - 16, this.y - 6, "#898d88", 2);
            this.smokeTimer = 0.08;
        }
        for (const zombie of zombies) {
            if (!zombie.dead && zombie.row === this.row && Math.abs(zombie.x - this.x) < 34) {
                zombie.takeDamage(zombie.maxHealth + 1);
                onKill();
                sound.playPop();
            }
        }
        if (this.x > 850) {
            this.active = false;
            if (this.charges > 0) {
                this.used = false;
                this.x = 55;
            }
        }
    }

    draw(context) {
        if (!this.active && this.used) return;
        const sprite = this.assets?.get("lawnmower.png");
        if (sprite?.complete && sprite.naturalWidth > 0) {
            context.save();
            if (this.golden) context.filter = "sepia(1) saturate(3) hue-rotate(8deg)";
            context.drawImage(sprite, this.x - 25, this.y - 20, 50, 40);
            context.restore();
            return;
        }
        context.font = "30px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("🚜", this.x, this.y + 4);
    }
}
