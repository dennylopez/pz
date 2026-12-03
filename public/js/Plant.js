export class Plant {
    static TYPES = {
        sunflower: { name: "Girasol", icon: "🌻", cost: 50, health: 300, color: "#f5c84c" },
        peashooter: { name: "Lanzaguisantes", icon: "🌱", cost: 100, health: 300, color: "#57a64b" },
        wallnut: { name: "Nuez", icon: "🥜", cost: 50, health: 4000, color: "#9b6844" },
        potato: { name: "Papapum", icon: "🥔", cost: 25, health: 300, color: "#c69054" },
        snowpea: { name: "Hielo", icon: "❄️", cost: 175, health: 300, color: "#63c9e8" },
    };

    constructor(type, row, column, grid, upgrades = []) {
        const definition = Plant.TYPES[type];
        if (!definition) throw new Error(`Tipo de planta desconocido: ${type}`);
        this.type = type;
        this.definition = definition;
        this.row = row;
        this.column = column;
        this.grid = grid;
        this.health = definition.health * (type === "wallnut" && upgrades.includes("wallnut_health") ? 1.2 : 1);
        this.maxHealth = this.health;
        this.age = 0;
        this.cooldown = Math.random() * 0.3;
        this.armed = false;
        this.dead = false;
        this.mineFuse = 0;
        this.position = grid.center(row, column);
        this.x = this.position.x;
        this.y = this.position.y;
    }

    update(dt, game) {
        this.age += dt;
        if (this.type === "sunflower") {
            this.cooldown += dt;
            if (this.cooldown >= 24) {
                this.cooldown -= 24;
                game.sunManager.addSun(this.x, this.y - 20, false);
            }
        } else if (this.type === "peashooter" || this.type === "snowpea") {
            this.cooldown += dt;
            const target = game.zombies
                .filter((zombie) => zombie.row === this.row && zombie.x > this.x - 12 && !zombie.dead)
                .sort((a, b) => a.x - b.x)[0];
            if (target && this.cooldown >= 1.45) {
                this.cooldown = 0;
                game.peas.push(new game.PeaClass(
                    this.x + 18,
                    this.y - 5,
                    this.row,
                    this.type === "snowpea",
                    game.upgrades.includes("pea_damage"),
                    game.upgrades.includes("slow_bonus"),
                ));
                game.sound.playShot(this.type === "snowpea");
            }
        } else if (this.type === "potato" && !this.armed && this.age >= 8) {
            this.armed = true;
        }
    }

    draw(context, time) {
        const bob = Math.sin(time / 330 + this.column) * 2;
        context.save();
        context.translate(this.x, this.y + bob);
        context.fillStyle = "rgb(36 57 28 / 15%)";
        context.beginPath();
        context.ellipse(0, 20, 25, 7, 0, 0, Math.PI * 2);
        context.fill();
        context.font = "39px system-ui, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.globalAlpha = this.type === "potato" && !this.armed ? 0.62 : 1;
        context.fillText(this.definition.icon, 0, 0);
        context.globalAlpha = 1;
        if (this.health < this.maxHealth * 0.72) {
            const width = 34;
            context.fillStyle = "#512f26";
            context.fillRect(-width / 2, 26, width, 4);
            context.fillStyle = "#78c64c";
            context.fillRect(-width / 2, 26, width * Math.max(0, this.health / this.maxHealth), 4);
        }
        if (this.type === "wallnut" && this.health < this.maxHealth * 0.66) {
            context.strokeStyle = "#573b2b";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(-5, -12);
            context.lineTo(1, -3);
            context.lineTo(-3, 5);
            if (this.health < this.maxHealth * 0.33) {
                context.moveTo(6, -8);
                context.lineTo(2, 0);
                context.lineTo(8, 8);
            }
            context.stroke();
        }
        if (this.type === "potato" && !this.armed) {
            context.fillStyle = "#fff8d8";
            context.font = "10px system-ui";
            context.fillText("armándose", 0, 31);
        }
        context.restore();
    }
}
