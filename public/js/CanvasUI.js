import { Plant } from "./Plant.js?v=4";

const WORLD_NAMES = ["Día", "Noche", "Piscina", "Niebla", "Tejado"];
const DIFFICULTIES = ["Fácil", "Medio", "Difícil", "Profesional"];

export class CanvasUI {
    constructor(game) {
        this.game = game;
        this.areas = [];
    }

    hitTest(x, y) {
        return [...this.areas].reverse().find(
            (area) => x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height,
        )?.action ?? null;
    }

    registerArea(x, y, width, height, action) {
        const minimum = this.game.minimumTouchTarget;
        const hitWidth = Math.max(width, minimum);
        const hitHeight = Math.max(height, minimum);
        this.areas.push({
            x: x - (hitWidth - width) / 2,
            y: y - (hitHeight - height) / 2,
            width: hitWidth,
            height: hitHeight,
            action,
        });
    }

    button(context, label, x, y, width, height, action, selected = false, disabled = false) {
        const pointer = this.game.pointerPosition;
        const hovered = !disabled && pointer.x >= x && pointer.x <= x + width
            && pointer.y >= y && pointer.y <= y + height;
        const pressed = hovered && performance.now() < this.game.uiPressedUntil;
        const offset = pressed ? 2 : hovered ? -2 : 0;
        context.fillStyle = disabled ? "#726e5e" : "#493522";
        context.fillRect(x, y + 4, width, height - 2);
        context.fillStyle = disabled ? "#bbb49d" : selected ? "#e1bc64" : hovered ? "#b88b4a" : "#987044";
        context.fillRect(x, y + offset, width, height - 4);
        context.fillStyle = disabled ? "#77715e" : selected ? "#f5e1a3" : "#f6edcf";
        context.fillRect(x + 3, y + offset + 3, width - 6, height - 10);
        context.strokeStyle = hovered ? "#fff0bc" : "#6f5131";
        context.lineWidth = hovered ? 2 : 1;
        context.strokeRect(x + 1, y + offset + 1, width - 2, height - 6);
        context.fillStyle = disabled ? "#77715e" : "#493b27";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = `bold ${width < 90 ? 11 : 15}px system-ui`;
        context.fillText(label, x + width / 2, y + height / 2 + offset, width - 12);
        if (!disabled) this.registerArea(x, y, width, height, action);
    }

    panel(context, title) {
        context.fillStyle = "rgb(16 28 20 / 78%)";
        context.fillRect(0, 0, 800, 500);
        context.fillStyle = "#493927";
        context.fillRect(88, 52, 624, 396);
        context.fillStyle = "#d7c294";
        context.fillRect(94, 58, 612, 384);
        context.strokeStyle = "#f3dfaa";
        context.lineWidth = 3;
        context.strokeRect(96, 60, 608, 380);
        context.fillStyle = "#493927";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "bold 27px system-ui";
        context.fillText(title, 400, 91);
    }

    draw(context) {
        this.areas = [];
        if (this.game.state === "menu") this.drawMainMenu(context);
        else if (this.game.state === "gallery") this.drawGallery(context);
        else if (this.game.state === "map") this.drawMap(context);
        else if (this.game.state === "seeds") this.drawSeeds(context);
        else if (this.game.state === "options") this.drawOptions(context);
        else if (this.game.state === "garden") this.drawGarden(context);
        else if (this.game.state === "tree") this.drawTree(context);
        else if (this.game.state === "shop") this.drawShop(context);
        else if (this.game.state === "paused") this.drawPause(context);
        else if (this.game.state === "won") this.drawResult(context, true);
        else if (this.game.state === "lost") this.drawResult(context, false);
        else this.drawHud(context);
        if (this.game.debugMode) this.drawDebugPanel(context);
        this.drawFullscreenButton(context);
    }

    drawBackdrop(context) {
        context.fillStyle = "#263f2b";
        context.fillRect(0, 0, 800, 500);
        context.fillStyle = "#314d34";
        context.beginPath();
        context.arc(400, 222, 214, Math.PI, 0);
        context.fill();
        context.fillStyle = "#37583a";
        for (let index = 0; index < 11; index += 1) {
            const x = 70 + index * 66;
            context.beginPath();
            context.ellipse(x, 355 + Math.sin(index * 2) * 9, 20, 42, -0.5, 0, Math.PI * 2);
            context.fill();
        }
        context.fillStyle = "#58452f";
        context.fillRect(35, 25, 730, 450);
        context.fillStyle = "#d8c49a";
        context.fillRect(43, 33, 714, 434);
        context.strokeStyle = "#9c7951";
        context.lineWidth = 3;
        context.strokeRect(48, 38, 704, 424);
    }

    drawMainMenu(context) {
        this.drawBackdrop(context);
        context.save();
        context.translate(199, 115);
        context.strokeStyle = "#705432";
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(0, 20);
        context.lineTo(0, -10);
        context.stroke();
        context.fillStyle = "#6b9b4b";
        context.beginPath();
        context.ellipse(-10, -5, 8, 15, -0.65, 0, Math.PI * 2);
        context.ellipse(10, -14, 8, 15, 0.65, 0, Math.PI * 2);
        context.fill();
        context.restore();
        context.fillStyle = "#315b36";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "bold 36px Georgia, serif";
        context.fillText("Raíces del Alba", 438, 116);
        context.fillStyle = "#6b5638";
        context.font = "16px system-ui";
        context.fillText("Cuida el jardín. Mantén la vida en cada senda.", 400, 151);
        const actions = [
            ["Jugar", "play"],
            ["Jardín Zen", "open:garden"],
            ["Árbol Sabio", "open:tree"],
            ["Tienda", "open:shop"],
            ["Galería de sprites", "open:gallery"],
            ["Opciones", "options"],
        ];
        actions.forEach(([label, action], index) => {
            this.button(context, label, 290, 175 + index * 42, 220, 36, action);
        });
        const player = this.game.player?.player;
        context.fillStyle = "#6b5638";
        context.font = "13px system-ui";
        context.fillText(`${player?.name ?? "Jardinero"}  ·  ${player?.coins ?? 0} piedras`, 400, 446);
    }

    drawMap(context) {
        this.panel(context, "Mapa del jardín");
        this.button(context, "Volver", 112, 390, 105, 34, "back");
        for (let world = 0; world < WORLD_NAMES.length; world += 1) {
            const x = 112 + world * 115;
            this.button(context, WORLD_NAMES[world], x, 119, 106, 34, `world:${world}`, world === this.game.selectedMapWorld);
        }
        const worldLevels = [];
        for (let level = 1; level <= 400; level += 1) {
            if (this.worldIndexForLevel(level) === this.game.selectedMapWorld) worldLevels.push(level);
        }
        const maxPage = Math.max(0, Math.ceil(worldLevels.length / 20) - 1);
        this.game.mapPage = Math.min(this.game.mapPage, maxPage);
        const start = this.game.mapPage * 20;
        const completed = new Map((this.game.progress?.completed_levels ?? []).map((item) => [
            Number(item.level_id),
            Number(item.stars ?? 0),
        ]));
        context.fillStyle = "#493b27";
        context.font = "bold 14px system-ui";
        context.textAlign = "center";
        context.fillText(`${WORLD_NAMES[this.game.selectedMapWorld]} · ${DIFFICULTIES[Math.min(3, Math.floor(((worldLevels[start] ?? 1) - 1) / 100))]}`, 400, 177);
        for (let index = start; index < Math.min(start + 20, worldLevels.length); index += 1) {
            const level = worldLevels[index];
            const column = (index - start) % 5;
            const row = Math.floor((index - start) / 5);
            const x = 151 + column * 103;
            const y = 198 + row * 42;
            const locked = level > (this.game.progress?.current_level ?? 1);
            const stars = completed.get(level) ?? 0;
            this.button(context, locked ? "" : `${level}${stars ? `  ★${stars}` : ""}`, x, y, 88, 34, `select-level:${level}`, level === (this.game.progress?.current_level ?? 1), locked);
            if (locked) this.drawLock(context, x + 44, y + 17);
        }
        this.button(context, "‹", 315, 390, 40, 34, `page:${Math.max(0, this.game.mapPage - 1)}`, false, this.game.mapPage === 0);
        context.fillStyle = "#493b27";
        context.font = "14px system-ui";
        context.fillText(`${this.game.mapPage + 1} / ${maxPage + 1}`, 400, 407);
        this.button(context, "›", 445, 390, 40, 34, `page:${Math.min(maxPage, this.game.mapPage + 1)}`, false, this.game.mapPage >= maxPage);
    }

    drawSeeds(context) {
        this.panel(context, `Nivel ${this.game.level?.id ?? 1} · Elegir semillas`);
        this.button(context, "Volver", 112, 390, 105, 34, "back-map");
        const level = this.game.level;
        const difficulty = level ? DIFFICULTIES[Math.min(3, Math.floor((level.id - 1) / 100))] : "";
        context.fillStyle = "#493b27";
        context.textAlign = "center";
        context.font = "14px system-ui";
        context.fillText(`${level?.world ?? ""} · ${difficulty} · ${level?.waves.length ?? 0} oleadas`, 400, 125);
        const kinds = this.zombieTypesForLevel(level?.id ?? 1);
        context.fillText(`Amenazas: ${kinds.join(" · ")}`, 400, 148);
        const seeds = this.game.availableSeeds.slice(0, this.game.seedSlotLimit ?? 8);
        seeds.forEach((key, index) => {
            const column = index % 4;
            const row = Math.floor(index / 4);
            const x = 136 + column * 135;
            const y = 176 + row * 82;
            const definition = Plant.TYPES[key];
            const selected = this.game.seedSelection.includes(key);
            this.button(context, "", x, y, 120, 68, `seed-choice:${key}`, selected);
            const sheet = this.game.assets?.spriteSheet;
            const sheetKey = Plant.SPRITE_SHEETS[key];
            const drawn = sheetKey && sheet?.draw(context, sheetKey, 0, x + 27, y + 53, 40);
            const sprite = this.game.assets?.get(definition.asset);
            if (!drawn && sprite?.width > 0) context.drawImage(sprite, x + 7, y + 13, 40, 40);
            context.fillStyle = "#493b27";
            context.textAlign = "left";
            context.font = "bold 12px system-ui";
            context.fillText(this.fitText(context, definition.name, 64), x + 51, y + 26, 64);
            context.font = "12px system-ui";
            context.fillText(`☀ ${definition.cost}`, x + 51, y + 48);
            if (selected) {
                context.strokeStyle = "#d0a63f";
                context.lineWidth = 3;
                context.strokeRect(x + 2, y + 2, 116, 64);
            }
        });
        context.textAlign = "center";
        context.fillStyle = "#493b27";
        context.font = "12px system-ui";
        context.fillText(`${this.game.seedSelection.length}/8 espacios`, 400, 357);
        this.button(context, "¡A jugar!", 495, 385, 175, 42, "start-level", true, this.game.seedSelection.length === 0);
    }

    drawGallery(context) {
        this.drawScreenPanel(context, "Galería de tiras animadas", "Cada muestra reproduce sus cuatro cuadros.");
        const manifest = this.game.assets?.spriteSheet?.manifest ?? {};
        const frames = this.game.assets?.spriteSheet;
        const names = {
            cabbage_pult: "Coltapulta",
            cherry_bomb: "Cereza explosiva",
            chomper: "Carnívora",
            corn_pult: "Maíz-pulta",
            flower_pot: "Maceta",
            jalapeno: "Jalapeño",
            lily_pad: "Nenúfar",
            melon_pult: "Melonpulta",
            peashooter: "Lanzaguisantes",
            potato_mine: "Papapum",
            wallnut: "Nuez",
            zombie_bucket_walk: "Zombi con cubo",
            zombie_cone_walk: "Zombi con cono",
            zombie_eat: "Zombi comiendo",
            zombie_walk: "Zombi caminando",
        };
        Object.entries(manifest).forEach(([key, definition], index) => {
            const column = index % 5;
            const row = Math.floor(index / 5);
            const x = 68 + column * 133;
            const y = 102 + row * 104;
            context.fillStyle = "#fff4d8";
            context.fillRect(x, y, 126, 96);
            context.strokeStyle = "#9c7951";
            context.strokeRect(x, y, 126, 96);
            const frameIndex = Math.floor(performance.now() / 180) % definition.frames;
            const drawn = frames?.draw(context, key, frameIndex, x + 63, y + 67, 55);
            if (!drawn) {
                context.fillStyle = "#65543a";
                context.font = "12px system-ui";
                context.textAlign = "center";
                context.fillText("Sprite no disponible", x + 63, y + 46);
            }
            context.fillStyle = "#493b27";
            context.font = "bold 11px system-ui";
            context.textAlign = "center";
            context.fillText(names[key] ?? key.replace(/_/g, " "), x + 63, y + 84, 118);
        });
    }

    drawOptions(context) {
        this.panel(context, "Opciones");
        this.button(context, "Volver", 112, 390, 105, 34, "back");
        this.button(context, `Sonido: ${this.game.sound.enabled ? "Sí" : "No"}`, 128, 128, 190, 42, "toggle-sound");
        this.drawVolumeControl(context, "Efectos", "sound", this.game.sound.soundVolume, 128);
        this.button(context, `Música: ${this.game.options.isMusicEnabled?.() ? "Sí" : "No"}`, 128, 186, 190, 42, "toggle-music");
        this.drawVolumeControl(context, "Música", "music", this.game.sound.musicVolume, 186);
        this.button(context, `Turbo predeterminado: ${this.game.options.getDefaultTurbo?.() === 2 ? "2x" : "1x"}`, 260, 252, 280, 42, "toggle-default-turbo");
        this.button(context, `Contador FPS: ${this.game.fpsEnabled ? "Sí" : "No"}`, 260, 305, 280, 42, "toggle-fps");
    }

    drawVolumeControl(context, label, channel, volume, y) {
        context.fillStyle = "#493b27";
        context.textAlign = "left";
        context.textBaseline = "middle";
        context.font = "12px system-ui";
        context.fillText(label, 342, y + 21);
        this.button(context, "−", 405, y, 32, 42, `volume:${channel}:down`, false, volume <= 0);
        context.fillStyle = "#66553b";
        context.fillRect(447, y + 16, 90, 10);
        context.fillStyle = "#6e974b";
        context.fillRect(447, y + 16, 90 * volume, 10);
        this.button(context, "+", 546, y, 32, 42, `volume:${channel}:up`, false, volume >= 1);
        context.fillStyle = "#493b27";
        context.textAlign = "left";
        context.font = "12px system-ui";
        context.fillText(`${Math.round(volume * 100)}%`, 586, y + 21);
    }

    drawPause(context) {
        this.panel(context, "Partida en pausa");
        const actions = [
            ["Continuar", "continue"],
            ["Reiniciar nivel", "restart"],
            ["Jardín Zen", "open:garden"],
            ["Árbol Sabio", "open:tree"],
            ["Tienda", "open:shop"],
            [`Turbo ${this.game.speedMultiplier}x`, "toggle-turbo"],
            [`Sonido ${this.game.sound.enabled ? "ON" : "OFF"}`, "toggle-sound"],
            [`Música ${this.game.sound.musicEnabled ? "ON" : "OFF"}`, "toggle-music"],
            ["Salir al mapa", "map"],
        ];
        actions.forEach(([label, action], index) => {
            const column = index % 2;
            const row = Math.floor(index / 2);
            this.button(context, label, 166 + column * 244, 126 + row * 54, 220, 42, action);
        });
    }

    drawScreenPanel(context, title, subtitle) {
        this.drawBackdrop(context);
        context.fillStyle = "#493927";
        context.fillRect(40, 20, 720, 460);
        context.fillStyle = "#d7c294";
        context.fillRect(46, 26, 708, 448);
        context.strokeStyle = "#f3dfaa";
        context.lineWidth = 3;
        context.strokeRect(48, 28, 704, 444);
        context.fillStyle = "#315b36";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "bold 27px Georgia, serif";
        context.fillText(title, 400, 58);
        context.fillStyle = "#65543a";
        context.font = "13px system-ui";
        context.fillText(subtitle, 400, 83);
        this.button(context, "Volver", 96, 432, 112, 36, "back-panel");
    }

    drawPanelState(context) {
        if (this.game.panelLoading) {
            context.fillStyle = "#493b27";
            context.textAlign = "center";
            context.font = "bold 17px system-ui";
            context.fillText("Cargando datos del jardín…", 400, 255);
            return false;
        }
        if (this.game.panelError) {
            context.fillStyle = "#8b3028";
            context.textAlign = "center";
            context.font = "bold 15px system-ui";
            context.fillText(this.fitText(context, this.game.panelError, 620), 400, 255);
            return false;
        }
        return Boolean(this.game.panelData);
    }

    drawGarden(context) {
        this.drawScreenPanel(context, "Jardín Zen", "Cuida los brotes y recoge las monedas que acumulan.");
        if (!this.drawPanelState(context)) return;
        const pots = this.game.panelData;
        pots.forEach((pot, index) => {
            const column = index % 3;
            const row = Math.floor(index / 3);
            const x = 64 + column * 224;
            const y = 108 + row * 155;
            context.fillStyle = "#755438";
            context.fillRect(x, y, 210, 142);
            context.fillStyle = "#fff4d8";
            context.fillRect(x + 3, y + 3, 204, 136);
            context.fillStyle = "#493b27";
            context.textAlign = "left";
            context.font = "bold 15px system-ui";
            context.fillText(`Maceta ${pot.slot_id}`, x + 12, y + 22);
            context.font = "25px system-ui";
            context.textAlign = "center";
            context.fillText(pot.plant_key ? "🌱" : "🪴", x + 105, y + 51);
            context.fillStyle = "#65543a";
            context.font = "11px system-ui";
            if (pot.plant_key) {
                context.fillText(`Agua ${pot.water} · Abono ${pot.fertilizer}`, x + 105, y + 74);
                context.fillText(`Felicidad ${pot.happiness}% · ${pot.passive_coins} monedas`, x + 105, y + 89);
                const actions = [
                    ["Agua", "water", false],
                    ["Abono", "fertilize", false],
                    ["Cosecha", "harvest", Number(pot.happiness) < 50],
                ];
                actions.forEach(([label, action, disabled], actionIndex) => {
                    this.button(context, label, x + 9 + actionIndex * 65, y + 101, 61, 30,
                        `garden:${pot.slot_id}:${action}`, false, disabled);
                });
            } else {
                const coins = Number(this.game.player?.player?.coins ?? 0);
                context.fillText("Vacía · plantar cuesta 10 monedas", x + 105, y + 79);
                this.button(context, "Plantar", x + 65, y + 96, 80, 31,
                    `garden:${pot.slot_id}:plant`, false, coins < 10);
            }
        });
    }

    drawTree(context) {
        this.drawScreenPanel(context, "Árbol Sabio", "Aliméntalo con abono para revelar sus mejoras permanentes.");
        if (!this.drawPanelState(context)) return;
        const tree = this.game.panelData;
        const sprite = this.game.assets?.get("tree_of_wisdom.png");
        if (sprite?.width > 0) context.drawImage(sprite, 100, 122, 200, 230);
        else {
            context.fillStyle = "#65834a";
            context.beginPath();
            context.arc(200, 220, 76, 0, Math.PI * 2);
            context.fill();
        }
        context.fillStyle = "#493b27";
        context.textAlign = "left";
        context.font = "bold 19px system-ui";
        context.fillText(`Altura: ${tree.height} m`, 360, 139);
        context.font = "14px system-ui";
        context.fillText(`Abono disponible: ${tree.fertilizer_available}`, 360, 170);
        context.fillStyle = "#8a754f";
        context.fillRect(360, 188, 340, 16);
        context.fillStyle = "#6e974b";
        context.fillRect(360, 188, 340 * Math.min(1, Number(tree.height) / 100), 16);
        context.font = "bold 14px system-ui";
        context.fillText("Mejoras desbloqueadas", 360, 237);
        const names = Object.values(tree.upgrades ?? {})
            .map((key) => tree.upgrade_names?.[key])
            .filter(Boolean);
        context.font = "13px system-ui";
        if (names.length) {
            names.forEach((name, index) => context.fillText(`• ${name}`, 366, 264 + index * 25, 324));
        } else {
            context.fillText("Todavía no hay mejoras.", 366, 264);
        }
        if (tree.next_upgrade_at) {
            context.fillText(`Próxima mejora: ${tree.next_upgrade_at} m`, 360, 374);
        } else {
            context.fillText("El árbol alcanzó su máximo crecimiento.", 360, 374);
        }
        this.button(context, "Dar abono", 472, 390, 150, 34, "tree:feed", false,
            Number(tree.fertilizer_available) < 1 || Number(tree.height) >= 100);
    }

    drawShop(context) {
        this.drawScreenPanel(context, "Tienda del Jardín", "Monedas disponibles: " + Number(this.game.panelData?.coins ?? 0));
        if (!this.drawPanelState(context)) return;
        const shop = this.game.panelData;
        const inventory = new Map((shop.inventory ?? []).map((item) => [item.item_key, Number(item.quantity)]));
        Object.entries(shop.items ?? {}).forEach(([key, item], index) => {
            const column = index % 2;
            const row = Math.floor(index / 2);
            const x = 68 + column * 336;
            const y = 104 + row * 40;
            context.fillStyle = "#fff4d8";
            context.fillRect(x, y, 326, 36);
            context.strokeStyle = "#9c7951";
            context.lineWidth = 1;
            context.strokeRect(x, y, 326, 36);
            context.fillStyle = "#493b27";
            context.textAlign = "left";
            context.font = "bold 11px system-ui";
            context.fillText(this.fitText(context, item.name, 208), x + 8, y + 13);
            context.font = "10px system-ui";
            const quantity = Number(inventory.get(key) ?? 0);
            context.fillText(quantity > 0
                ? `${item.price} monedas · tienes ${quantity}`
                : `${item.price} monedas`, x + 8, y + 27);
            const owned = item.plant && Number(inventory.get(`plant_${item.plant}`) ?? 0) > 0;
            const disabled = owned || Number(shop.coins) < Number(item.price);
            this.button(context, owned ? "Listo" : "Comprar", x + 236, y + 3, 82, 30,
                `shop:buy:${key}`, false, disabled);
        });
    }

    fitText(context, value, maxWidth) {
        const text = String(value ?? "");
        if (context.measureText(text).width <= maxWidth) return text;
        let shortened = text;
        while (shortened.length > 1 && context.measureText(`${shortened}…`).width > maxWidth) {
            shortened = shortened.slice(0, -1);
        }
        return `${shortened}…`;
    }

    drawLock(context, x, y) {
        context.save();
        context.strokeStyle = "#43351f";
        context.lineWidth = 4;
        context.beginPath();
        context.arc(x, y - 2, 8, Math.PI, 0);
        context.stroke();
        context.fillStyle = "#6d5632";
        context.fillRect(x - 11, y - 2, 22, 16);
        context.fillStyle = "#e7d5a5";
        context.beginPath();
        context.arc(x, y + 5, 2, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    drawResult(context, won) {
        this.panel(context, won ? "Jardín protegido" : "El jardín necesita ayuda");
        context.fillStyle = "#b18435";
        context.textAlign = "center";
        context.font = "bold 26px system-ui";
        const stars = "★".repeat(this.game.stars ?? 0) + "☆".repeat(3 - (this.game.stars ?? 0));
        context.fillText(stars, 400, 155);
        context.fillStyle = "#493b27";
        context.font = "16px system-ui";
        context.fillText(won ? "¡Recompensa recogida!" : "Las sendas siguen abiertas", 400, 193);
        context.fillText(`Puntuación: ${this.game.score}`, 400, 220);
        this.button(context, "Mapa de niveles", 206, 256, 180, 44, "map");
        const nextAction = won && this.game.level?.id < 400 ? "next-level" : "restart";
        const nextLabel = won && this.game.level?.id < 400 ? "Siguiente nivel" : won ? "Jugar nivel 400" : "Reintentar";
        this.button(context, nextLabel, 414, 256, 180, 44, nextAction, true);
    }

    drawHud(context) {
        const game = this.game;
        this.areas = [];
        const seeds = game.plantKeys.slice(0, game.seedSlotLimit ?? 8);
        const cardsStart = 94;
        const shovelX = cardsStart + seeds.length * 64;
        const trayRight = shovelX + 48 + 8;
        context.fillStyle = "rgb(55 38 25 / 94%)";
        context.fillRect(8, 8, trayRight - 8, 78);
        context.strokeStyle = "#c39b52";
        context.lineWidth = 2;
        context.strokeRect(10, 10, trayRight - 12, 74);
        context.fillStyle = "#f3e7c7";
        context.fillRect(17, 15, 72, 64);
        context.fillStyle = "#a87427";
        context.font = "bold 30px system-ui";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("☀", 53, 37);
        context.fillStyle = "#3e3423";
        context.font = "bold 19px system-ui";
        context.fillText(String(game.suns), 53, 64);
        seeds.forEach((key, index) => {
            const x = cardsStart + index * 64;
            const definition = Plant.TYPES[key];
            const cooldown = game.seedCooldowns.get(key) ?? 0;
            const affordable = game.suns >= definition.cost;
            const selected = game.selectedPlant === key;
            context.fillStyle = selected ? "#e1bc64" : "#eee3c5";
            context.fillRect(x, 15, 60, 64);
            const sheetKey = Plant.SPRITE_SHEETS[key];
            const drawn = sheetKey && game.assets?.spriteSheet?.draw(context, sheetKey, 0, x + 30, 47, 30);
            const sprite = game.assets?.get(definition.asset);
            if (!drawn && sprite?.width > 0) context.drawImage(sprite, x + 15, 17, 30, 30);
            else if (!drawn) {
                context.fillStyle = "#62844a";
                context.font = "25px system-ui";
                context.fillText(definition.icon, x + 30, 33);
            }
            if (!affordable) {
                context.fillStyle = "rgb(22 24 22 / 48%)";
                context.fillRect(x, 15, 60, 64);
            }
            if (cooldown > 0) {
                context.fillStyle = "rgb(37 42 39 / 62%)";
                const cooldownHeight = 64 * Math.min(
                    1,
                    cooldown / (definition.recharge * game.seedCooldownMultiplier),
                );
                context.fillRect(x, 79 - cooldownHeight, 60, cooldownHeight);
            }
            context.fillStyle = !affordable || cooldown > 0 ? "#fff0bc" : "#443724";
            context.textAlign = "center";
            context.font = "bold 9px system-ui";
            context.fillText(this.fitText(context, definition.name, 54), x + 30, 53);
            context.font = "bold 12px system-ui";
            context.fillText(String(definition.cost), x + 30, 69);
            if (selected) {
                context.strokeStyle = "#e5bd51";
                context.lineWidth = 3;
                context.strokeRect(x + 1, 16, 58, 62);
            }
            this.registerArea(x, 15, 60, 64, `plant:${key}`);
        });
        context.fillStyle = game.selectedPlant === "shovel" ? "#e1bc64" : "#eee3c5";
        context.fillRect(shovelX, 15, 48, 64);
        context.save();
        context.translate(shovelX + 24, 39);
        context.rotate(-0.55);
        context.strokeStyle = "#695336";
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(0, -13);
        context.lineTo(0, 9);
        context.stroke();
        context.fillStyle = "#9c8761";
        context.beginPath();
        context.moveTo(-7, 7);
        context.quadraticCurveTo(0, 4, 7, 7);
        context.lineTo(5, 14);
        context.quadraticCurveTo(0, 18, -5, 14);
        context.closePath();
        context.fill();
        context.restore();
        context.font = "10px system-ui";
        context.fillText("Quitar", shovelX + 24, 67);
        this.registerArea(shovelX, 15, 48, 64, "shovel");

        this.button(context, "Menú", 714, 13, 75, 38, "pause");
        const waves = game.level?.waves ?? [];
        const currentWave = Math.min(waves.length, game.waveIndex + 1);
        const current = waves[Math.min(game.waveIndex, waves.length - 1)];
        const waveProgress = waves.length
            ? Math.min(1, (game.waveIndex + (current ? game.waveSpawned / current.count : 1)) / waves.length)
            : 0;
        context.fillStyle = "rgb(48 37 25 / 92%)";
        context.fillRect(554, 469, 235, 27);
        context.fillStyle = "#f2e6c6";
        context.textAlign = "right";
        context.font = "bold 11px system-ui";
        context.fillText(`Nivel ${game.level?.id ?? 1} · Oleada ${currentWave}/${waves.length}`, 779, 478);
        context.fillStyle = "#61452c";
        context.fillRect(573, 486, 204, 6);
        context.fillStyle = "#97ad58";
        context.fillRect(573, 486, 204 * waveProgress, 6);
        context.fillStyle = "#d0bb82";
        context.beginPath();
        const headX = 573 + 204 * waveProgress;
        context.arc(headX, 489, 6, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#352c22";
        context.beginPath();
        context.arc(headX - 2, 488, 1, 0, Math.PI * 2);
        context.arc(headX + 2, 488, 1, 0, Math.PI * 2);
        context.fill();
        if (waves.length > 4) {
            const flags = Math.min(4, Math.floor(waves.length / 5));
            context.fillStyle = "#eee1ba";
            context.font = "12px system-ui";
            context.textAlign = "center";
            for (let index = 0; index < flags; index += 1) {
                context.fillText("⚑", 769 - index * 16, 494);
            }
        }
        if (game.reward) {
            context.fillStyle = "rgb(26 35 23 / 76%)";
            context.fillRect(200, 190, 400, 58);
            context.fillStyle = "#fff0bc";
            context.textAlign = "center";
            context.font = "bold 23px system-ui";
            context.fillText("¡Recoge la bolsa de monedas!", 400, 220);
        } else if (game.waveAnnouncementTime > 0) {
            context.fillStyle = "rgb(26 35 23 / 76%)";
            context.fillRect(200, 190, 400, 58);
            context.fillStyle = "#fff0bc";
            context.textAlign = "center";
            context.font = "bold 25px system-ui";
            context.fillText(game.waveAnnouncement, 400, 220);
        }
    }

    worldIndexForLevel(level) {
        if (level <= 100) return Math.floor((level - 1) / 50);
        if (level <= 200) return 2 + Math.floor((level - 101) / 50);
        if (level <= 300) return 4;
        return Math.floor(((level - 301) % 100) / 20);
    }

    drawDebugPanel(context) {
        const x = 20;
        const y = 104;
        context.fillStyle = "rgb(24 27 23 / 92%)";
        context.fillRect(x, y, 246, 94);
        context.strokeStyle = "#e5bd51";
        context.lineWidth = 2;
        context.strokeRect(x, y, 246, 94);
        context.fillStyle = "#fff0bc";
        context.textAlign = "left";
        context.font = "bold 14px system-ui";
        context.fillText("Depuración · B", x + 12, y + 20);
        this.button(context, "+500 soles", x + 12, y + 32, 104, 34, "debug:suns");
        this.button(context, "Saltar nivel", x + 128, y + 32, 104, 34, "debug:next-level");
        this.button(context, "Oleadas", x + 70, y + 71, 104, 30, "debug:waves", this.game.debugWavesVisible);

        if (!this.game.debugWavesVisible) return;
        const waves = this.game.level?.waves ?? [];
        if (waves.length === 0) return;
        const tableX = 284;
        const tableY = 104;
        const tableHeight = 40 + waves.length * 22;
        context.fillStyle = "rgb(24 27 23 / 94%)";
        context.fillRect(tableX, tableY, 488, tableHeight);
        context.strokeStyle = "#e5bd51";
        context.strokeRect(tableX, tableY, 488, tableHeight);
        context.fillStyle = "#fff0bc";
        context.font = "bold 12px system-ui";
        context.fillText(`Nivel ${this.game.level.id} · Oleadas`, tableX + 12, tableY + 18);
        waves.forEach((wave, index) => {
            context.font = "11px system-ui";
            context.fillText(
                `${index + 1}. ${wave.at}s · ${wave.count} zombis · ${wave.spawn_interval.toFixed(2)}s${wave.big ? " · GRANDE" : ""}`,
                tableX + 12,
                tableY + 38 + index * 22,
            );
        });
    }

    drawFullscreenButton(context) {
        this.button(
            context,
            document.fullscreenElement ? "Salir FS" : "Pantalla",
            620,
            13,
            86,
            38,
            "fullscreen",
        );
    }

    zombieTypesForLevel(level) {
        const types = ["Caminante"];
        if (level > 10) types.push("Saltador");
        if (level > 25) types.push("Blindado");
        if (level > 100) types.push("Corredor");
        if (level > 200) types.push("Excavador");
        if (level > 300) types.push("Gigante");
        return types;
    }
}
