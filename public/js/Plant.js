export class Plant {
    static TYPES = {
        sunflower: { name: "Girasol", icon: "🌻", asset: "sunflower.png", cost: 50, health: 300, color: "#f5c84c" },
        peashooter: { name: "Lanzaguisantes", icon: "🌱", asset: "peashooter.png", cost: 100, health: 300, color: "#57a64b" },
        wallnut: { name: "Nuez", icon: "🥔", asset: "wallnut.png", cost: 50, health: 4000, color: "#9b6844" },
        potato: { name: "Papapum", icon: "🥔", asset: "potato_mine.png", cost: 25, health: 300, color: "#c69054" },
        snowpea: { name: "Hielo", icon: "❄️", asset: "snow_pea.png", cost: 175, health: 300, color: "#63c9e8" },
        repeater: { name: "Repetidora", icon: "🌱", asset: "repeater.png", cost: 200, health: 300, color: "#478c3b" },
        chomper: { name: "Carnívora", icon: "🪴", asset: "chomper.png", cost: 150, health: 300, color: "#8a4baf" },
        cherrybomb: { name: "Cereza", icon: "🍒", asset: "cherry_bomb.png", cost: 150, health: 300, color: "#c92a2a" }
    };

    // Cache estático de imágenes para evitar recargas constantes
    static imageCache = {};

    static getImage(filename) {
        if (!filename) return null;
        if (!Plant.imageCache[filename]) {
            const img = new Image();
            img.src = `assets/${filename}`;
            Plant.imageCache[filename] = img;
        }
        return Plant.imageCache[filename];
    }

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

        // Máquina de estados visuales y gestos
        this.state = 'IDLE'; // 'IDLE', 'ALERT', 'CHARGING', 'SHOOTING', 'RECOIL'
        this.stateTime = 0;
        this.alertIntensity = 0; // Transición suave entre 0 (idle) y 1 (alerta)
        this.recoilAnim = 0;     // Impulso de retroceso por disparo (0 a 1)

        // Precargar sprite
        if (definition.asset) {
            Plant.getImage(definition.asset);
        }
    }

    update(dt, game) {
        this.age += dt;
        this.stateTime += dt;

        // 1. Detección de carril para estados de alerta y anticipación
        const isShooter = (this.type === "peashooter" || this.type === "snowpea" || this.type === "repeater");
        let zombieInLane = false;
        let nearestZombie = null;

        if (game && game.zombies) {
            const laneZombies = game.zombies.filter(z => 
                z.row === this.row && 
                z.x > this.x - 15 && 
                !z.dead && 
                z.health > 0
            );
            if (laneZombies.length > 0) {
                zombieInLane = true;
                laneZombies.sort((a, b) => a.x - b.x);
                nearestZombie = laneZombies[0];
            }
        }

        // Transición de alerta suave
        const targetAlert = zombieInLane ? 1 : 0;
        this.alertIntensity += (targetAlert - this.alertIntensity) * Math.min(1, dt * 6);

        // Amortiguación del retroceso
        if (this.recoilAnim > 0) {
            this.recoilAnim = Math.max(0, this.recoilAnim - dt * 4.5);
        }

        // 2. Comportamiento por tipo de planta
        if (this.type === "sunflower") {
            this.cooldown += dt;
            if (this.cooldown >= 24) {
                this.cooldown -= 24;
                if (game && game.sunManager) {
                    game.sunManager.addSun(this.x, this.y - 20, false);
                }
            }
        } else if (isShooter) {
            this.cooldown += dt;
            const shootInterval = 1.45;
            const chargeLeadTime = 0.22; // Inicia el gesto de cargar 0.22s antes de disparar

            if (nearestZombie) {
                if (this.cooldown >= shootInterval - chargeLeadTime && this.cooldown < shootInterval) {
                    this.state = 'CHARGING';
                } else if (this.recoilAnim > 0.1) {
                    this.state = 'RECOIL';
                } else {
                    this.state = 'ALERT';
                }

                if (this.cooldown >= shootInterval) {
                    this.cooldown = 0;
                    this.state = 'SHOOTING';
                    this.recoilAnim = 1.0;

                    if (game && game.peas && game.PeaClass) {
                        game.peas.push(new game.PeaClass(
                            this.x + 22,
                            this.y - 8,
                            this.row,
                            this.type === "snowpea",
                            game.upgrades ? game.upgrades.includes("pea_damage") : false,
                            game.upgrades ? game.upgrades.includes("slow_bonus") : false
                        ));
                    }
                    if (game && game.sound) {
                        game.sound.playShot(this.type === "snowpea");
                    }
                }
            } else {
                this.state = 'IDLE';
            }
        } else if (this.type === "potato" && !this.armed && this.age >= 8) {
            this.armed = true;
        }
    }

    draw(context, time) {
        context.save();

        // 1. Sombra suave realista en el suelo
        const shadowAlpha = 0.25;
        context.fillStyle = `rgba(15, 30, 10, ${shadowAlpha})`;
        context.beginPath();
        context.ellipse(this.x, this.y + 22, 28, 9, 0, 0, Math.PI * 2);
        context.fill();

        // 2. Cálculo de deformaciones y gestos naturales (Squash & Stretch)
        let scaleX = 1.0;
        let scaleY = 1.0;
        let rotation = 0;
        let offsetY = 0;

        if (this.type === "sunflower") {
            // Respiración rítmica y alegre
            const breathe = Math.sin(time / 280 + this.column);
            scaleY = 1.0 + breathe * 0.05;
            scaleX = 1.0 - breathe * 0.03;
            rotation = Math.sin(time / 450 + this.row) * 0.05;
        } else if (this.type === "wallnut") {
            // Balanceo pesado y lento
            const heavyBob = Math.sin(time / 500 + this.column);
            scaleY = 1.0 + heavyBob * 0.03;
            scaleX = 1.0 - heavyBob * 0.02;
            rotation = Math.sin(time / 700) * 0.02;
        } else {
            // Plantas atacantes (Lanzaguisantes / Hielo / etc)
            const idleWave = Math.sin(time / 320 + this.column) * 0.03;
            const idleBob = Math.sin(time / 260 + this.column) * 1.5;

            // Alerta: inclinación hacia el frente y temblor sutil de anticipación
            const alertTilt = this.alertIntensity * 0.09;
            const alertTremble = this.alertIntensity * Math.sin(time / 50) * 0.02;

            // Gesto de Carga (Anticipación): cabeza hacia atrás, cuerpo inflado
            let chargeStretchX = 0;
            let chargeStretchY = 0;
            let chargeTilt = 0;

            if (this.state === 'CHARGING') {
                const chargePhase = Math.sin(this.stateTime * 15);
                chargeStretchX = 0.12;  // Se infla
                chargeStretchY = -0.06; // Se agacha ligeramente
                chargeTilt = -0.08;     // Se inclina hacia atrás tomando impulso
            }

            // Gesto de Disparo y Retroceso (Expulsión violenta y recuperación)
            let recoilShiftX = 0;
            if (this.recoilAnim > 0) {
                // Impulso hacia atrás luego del disparo con recuperación amortiguada
                recoilShiftX = -Math.sin(this.recoilAnim * Math.PI) * 10;
                scaleX = 1.0 + Math.sin(this.recoilAnim * Math.PI) * 0.18;
                scaleY = 1.0 - Math.sin(this.recoilAnim * Math.PI) * 0.12;
            }

            offsetY = idleBob;
            rotation = idleWave + alertTilt + alertTremble + chargeTilt;
            scaleX += chargeStretchX;
            scaleY += chargeStretchY;
            this.currentRecoilShiftX = recoilShiftX;
        }

        // Anclar transformaciones a la base del tallo en el suelo
        const baseX = this.x + (this.currentRecoilShiftX || 0);
        const baseY = this.y + 24;

        context.translate(baseX, baseY + offsetY);
        context.rotate(rotation);
        context.scale(scaleX, scaleY);

        // 3. Renderizado del Sprite o Fallback
        const sprite = this.definition.asset ? Plant.getImage(this.definition.asset) : null;
        const renderWidth = 68;
        const renderHeight = 68;

        if (sprite && sprite.complete && sprite.naturalWidth > 0) {
            context.globalAlpha = (this.type === "potato" && !this.armed) ? 0.65 : 1.0;
            // Dibujar la imagen apoyada sobre la base
            context.drawImage(
                sprite,
                -renderWidth / 2,
                -renderHeight,
                renderWidth,
                renderHeight
            );
            context.globalAlpha = 1.0;
        } else {
            // Fallback con ícono emoji centrado si el asset está cargando
            context.font = "38px system-ui, sans-serif";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.globalAlpha = (this.type === "potato" && !this.armed) ? 0.62 : 1.0;
            context.fillText(this.definition.icon, 0, -renderHeight / 2);
            context.globalAlpha = 1.0;
        }

        // 4. Barra de vida si ha recibido daño
        if (this.health < this.maxHealth * 0.75) {
            const barWidth = 36;
            context.fillStyle = "#512f26";
            context.fillRect(-barWidth / 2, -renderHeight - 8, barWidth, 5);
            context.fillStyle = "#78c64c";
            context.fillRect(-barWidth / 2, -renderHeight - 8, barWidth * Math.max(0, this.health / this.maxHealth), 5);
        }

        // 5. Detalles de Nuez rota o Papapum armándose
        if (this.type === "wallnut" && this.health < this.maxHealth * 0.66) {
            context.strokeStyle = "#573b2b";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo(-6, -42);
            context.lineTo(2, -30);
            context.lineTo(-2, -20);
            if (this.health < this.maxHealth * 0.33) {
                context.moveTo(8, -38);
                context.lineTo(3, -28);
                context.lineTo(10, -18);
            }
            context.stroke();
        }

        if (this.type === "potato" && !this.armed) {
            context.fillStyle = "#fff8d8";
            context.font = "bold 10px system-ui";
            context.textAlign = "center";
            context.fillText("armándose", 0, 5);
        }

        context.restore();
    }
}
