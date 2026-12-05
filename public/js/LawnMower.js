import { BALANCE } from "./balance.js?v=2";

export class LawnMower {
    constructor(row, grid, assets = null, charges = 1) {
        this.row = row;
        this.grid = grid;
        this.assets = assets;
        this.charges = charges;
        this.golden = charges > 1;
        this.x = grid.left - 30;
        this.y = grid.rowCenterY(row, this.x);
        this.active = false;
        this.used = false;
        this.speed = BALANCE.mowerSpeed;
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
        this.y = this.grid.rowCenterY(this.row, this.x);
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
        if (this.x > this.grid.left + this.grid.width + 40) {
            this.active = false;
            if (this.charges > 0) {
                this.used = false;
                this.x = this.grid.left - 30;
            }
        }
    }

    draw(context) {
        if (!this.active && this.used) return;
        const sprite = this.assets?.get(this.golden ? "lawnmower_gold.png" : "lawnmower.png");
        if (sprite?.width > 0 && sprite?.height > 0) {
            context.drawImage(sprite, this.x - 25, this.y - 20, 50, 40);
            return;
        }
        context.font = "30px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("🚜", this.x, this.y + 4);
    }
}
