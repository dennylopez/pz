import { Plant } from "./Plant.js";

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

    button(context, label, x, y, width, height, action, selected = false, disabled = false) {
        context.fillStyle = disabled ? "#726e5e" : selected ? "#c39a43" : "#755438";
        context.fillRect(x, y, width, height);
        context.fillStyle = disabled ? "#bbb49d" : "#f6edcf";
        context.fillRect(x + 2, y + 2, width - 4, height - 4);
        context.fillStyle = disabled ? "#77715e" : "#493b27";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "bold 15px system-ui";
        context.fillText(label, x + width / 2, y + height / 2);
        if (!disabled) this.areas.push({ x, y, width, height, action });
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
        else if (this.game.state === "map") this.drawMap(context);
        else if (this.game.state === "seeds") this.drawSeeds(context);
        else if (this.game.state === "options") this.drawOptions(context);
        else if (this.game.state === "paused") this.drawPause(context);
        else if (this.game.state === "won") this.drawResult(context, true);
        else if (this.game.state === "lost") this.drawResult(context, false);
        else this.drawHud(context);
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
        context.font = "bold 36px system-ui";
        context.fillText("RAÍCES DEL ALBA", 438, 116);
        context.fillStyle = "#6b5638";
        context.font = "16px system-ui";
        context.fillText("Cuida el jardín. Mantén la vida en cada senda.", 400, 151);
        const actions = [
            ["Jugar", "play"],
            ["Jardín Zen", "open:garden"],
            ["Árbol Sabio", "open:tree"],
            ["Tienda", "open:shop"],
            ["Opciones", "options"],
        ];
        actions.forEach(([label, action], index) => {
            this.button(context, label, 290, 190 + index * 48, 220, 40, action);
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
            const x = 154 + column * 102;
            const y = 198 + row * 42;
            const locked = level > (this.game.progress?.current_level ?? 1);
            const stars = completed.get(level) ?? 0;
            this.button(context, locked ? "🔒" : `${level}${stars ? `  ★${stars}` : ""}`, x, y, 82, 34, `select-level:${level}`, level === (this.game.progress?.current_level ?? 1), locked);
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
            const sprite = this.game.assets?.get(definition.asset);
            if (sprite?.width > 0) context.drawImage(sprite, x + 7, y + 13, 40, 40);
            context.fillStyle = "#493b27";
            context.textAlign = "left";
            context.font = "bold 12px system-ui";
            context.fillText(definition.name, x + 51, y + 26);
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
        context.fillText(`${this.game.seedSelection.length} / ${this.game.seedSlotLimit ?? 8} seleccionadas`, 400, 357);
        this.button(context, "¡A jugar!", 495, 385, 175, 42, "start-level", true, this.game.seedSelection.length === 0);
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
        context.fillStyle = "rgb(55 38 25 / 94%)";
        context.fillRect(9, 8, 660, 78);
        context.strokeStyle = "#c39b52";
        context.lineWidth = 2;
        context.strokeRect(11, 10, 656, 74);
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
        const seeds = game.plantKeys.slice(0, game.seedSlotLimit ?? 8);
        seeds.forEach((key, index) => {
            const x = 94 + index * 64;
            const definition = Plant.TYPES[key];
            const cooldown = game.seedCooldowns.get(key) ?? 0;
            const affordable = game.suns >= definition.cost;
            const selected = game.selectedPlant === key;
            context.fillStyle = selected ? "#e1bc64" : "#eee3c5";
            context.fillRect(x, 15, 60, 64);
            const sprite = game.assets?.get(definition.asset);
            if (sprite?.width > 0) context.drawImage(sprite, x + 14, 18, 32, 32);
            else {
                context.fillStyle = "#62844a";
                context.font = "26px system-ui";
                context.fillText(definition.icon, x + 30, 34);
            }
            context.fillStyle = "#443724";
            context.font = "bold 12px system-ui";
            context.fillText(String(definition.cost), x + 30, 67);
            if (!affordable) {
                context.fillStyle = "rgb(22 24 22 / 48%)";
                context.fillRect(x, 15, 60, 64);
            }
            if (cooldown > 0) {
                context.fillStyle = "rgb(37 42 39 / 62%)";
                context.fillRect(x, 15, 60, 64 * Math.min(1, cooldown / (5 * game.seedCooldownMultiplier)));
            }
            if (selected) {
                context.strokeStyle = "#e5bd51";
                context.lineWidth = 3;
                context.strokeRect(x + 1, 16, 58, 62);
            }
            this.areas.push({ x, y: 15, width: 60, height: 64, action: `plant:${key}` });
        });
        const shovelX = 94 + seeds.length * 64;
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
        this.areas.push({ x: shovelX, y: 15, width: 48, height: 64, action: "shovel" });

        this.button(context, "Menú", 714, 13, 75, 38, "pause");
        const waves = game.level?.waves ?? [];
        const currentWave = Math.min(waves.length, game.waveIndex + 1);
        const current = waves[Math.min(game.waveIndex, waves.length - 1)];
        const waveProgress = waves.length
            ? Math.min(1, (game.waveIndex + (current ? game.waveSpawned / current.count : 1)) / waves.length)
            : 0;
        context.fillStyle = "rgb(48 37 25 / 86%)";
        context.fillRect(554, 449, 235, 43);
        context.fillStyle = "#f2e6c6";
        context.textAlign = "right";
        context.font = "bold 13px system-ui";
        context.fillText(`Nivel ${game.level?.id ?? 1} · Oleada ${currentWave}/${waves.length}`, 779, 460);
        context.fillStyle = "#61452c";
        context.fillRect(573, 469, 204, 11);
        context.fillStyle = "#97ad58";
        context.fillRect(573, 469, 204 * waveProgress, 11);
        context.fillStyle = "#d0bb82";
        context.beginPath();
        const headX = 573 + 204 * waveProgress;
        context.arc(headX, 474, 10, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#352c22";
        context.beginPath();
        context.arc(headX - 3, 472, 1.5, 0, Math.PI * 2);
        context.arc(headX + 3, 472, 1.5, 0, Math.PI * 2);
        context.fill();
        if (waves.length > 4) {
            const flags = Math.min(4, Math.floor(waves.length / 5));
            context.fillStyle = "#eee1ba";
            context.font = "12px system-ui";
            context.textAlign = "center";
            for (let index = 0; index < flags; index += 1) {
                context.fillText("⚑", 769 - index * 16, 486);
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
