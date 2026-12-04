import { Game } from "./Game.js";
import { SoundManager } from "./SoundManager.js?v=2";
import { AssetLoader } from "./AssetLoader.js";

const API_BASE = window.location.pathname.replace(/\/index\.php$/, "").replace(/\/$/, "");
const apiUrl = (endpoint) => `${API_BASE || "."}/${endpoint.replace(/^\/+/, "")}`;
const canvas = document.querySelector("#game-canvas");
const statusMessage = document.querySelector("#game-status");
const dialog = document.querySelector("#panel-dialog");
const panelTitle = document.querySelector("#panel-title");
const panelContent = document.querySelector("#panel-content");
const toast = document.querySelector("#toast");
const sound = new SoundManager();
let game;
let currentLevel = 1;
let campaignComplete = false;
let resumeAfterDialog = false;
let toastTimer;
let playerData;
let treeData;
let progressData;
let preparedLevel;

async function request(endpoint, options = {}) {
    const response = await fetch(apiUrl(endpoint), {
        credentials: "same-origin",
        headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}) },
        ...options,
    });
    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new Error("El servidor devolvió una respuesta no válida.");
    }
    if (!response.ok || payload.ok !== true) {
        throw new Error(payload.error || "No se pudo completar la solicitud.");
    }
    return payload.data;
}

function post(endpoint, data) {
    return request(endpoint, { method: "POST", body: JSON.stringify(data) });
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function setStatus(message) {
    statusMessage.textContent = message;
}

function updateResources(suns) {
    if (game) game.suns = suns;
}

async function startLevel(levelNumber) {
    setStatus("Preparando el jardín...");
    try {
        const [levelData, player, tree] = await Promise.all([
            request(`api/levels?level=${encodeURIComponent(levelNumber)}`),
            request("api/player"),
            request("api/tree"),
        ]);
        currentLevel = levelData.level.id;
        campaignComplete = levelData.progress.campaign_complete;
        playerData = player;
        treeData = tree;
        progressData = levelData.progress;
        preparedLevel = levelData;
        game.showSeedSelection(levelData.level, levelData.progress, player, tree);
        if (levelData.progress.campaign_complete) {
            setStatus("¡Has completado los 400 niveles! Puedes volver a jugar el último.");
        }
    } catch (error) {
        setStatus(error instanceof Error ? error.message : "No se pudo cargar el nivel.");
        showToast("No se pudo conectar con la partida.");
    }
}

async function restartLevel() {
    const seeds = [...game.plantKeys];
    setStatus("Reiniciando el jardín...");
    try {
        const [levelData, player, tree] = await Promise.all([
            request(`api/levels?level=${encodeURIComponent(currentLevel)}`),
            request("api/player"),
            request("api/tree"),
        ]);
        currentLevel = levelData.level.id;
        campaignComplete = levelData.progress.campaign_complete;
        playerData = player;
        treeData = tree;
        progressData = levelData.progress;
        preparedLevel = levelData;
        game.load(levelData.level, levelData.progress, player, tree, seeds);
    } catch (error) {
        setStatus(error instanceof Error ? error.message : "No se pudo reiniciar el nivel.");
        showToast("No se pudo reiniciar el nivel. Comprueba la conexión.");
    }
}

async function finishLevel(won, score) {
    if (won && campaignComplete) {
        setStatus("¡Has conquistado los 400 niveles!");
        return;
    }
    if (!won) {
        setStatus("Los zombis superaron las defensas. ¡Inténtalo otra vez!");
        showToast("Nivel fallido. Refuerza tus defensas y vuelve a intentarlo.");
        return;
    }
    setStatus("¡Victoria! Guardando tu progreso...");
    try {
        const result = await post("api/levels/complete", { level: currentLevel, score });
        campaignComplete = result.progress.campaign_complete;
        progressData = result.progress;
        game.progress = result.progress;
        playerData = await request("api/player");
        game.player = playerData;
        showToast(`Nivel superado. +${result.coins_earned} monedas.`);
        setStatus(currentLevel === 400 ? "¡Has conquistado los 400 niveles!" : "¡Jardín a salvo! Avanza al siguiente nivel.");
    } catch (error) {
        setStatus(error instanceof Error ? error.message : "No se pudo guardar el progreso.");
        showToast("No se pudo guardar la victoria. Comprueba la conexión.");
    }
}

function updateLevelPanel(kind, data) {
    panelContent.replaceChildren();
    if (kind === "garden") {
        const copy = document.createElement("p");
        copy.className = "dialog-copy";
        copy.textContent = "Planta brotes y riégalos para acumular monedas pasivas: 1 moneda cada 5 minutos por maceta.";
        panelContent.append(copy);
        const grid = document.createElement("div");
        grid.className = "garden-grid";
        for (const pot of data) {
            const card = document.createElement("article");
            card.className = "garden-pot";
            const sprout = document.createElement("span");
            sprout.className = "sprout";
            sprout.textContent = pot.plant_key ? "🌱" : "🪴";
            const title = document.createElement("strong");
            title.textContent = `Maceta ${pot.slot_id}`;
            const details = document.createElement("small");
            details.textContent = pot.plant_key
                ? `Agua ${pot.water} · Felicidad ${pot.happiness}% · ${pot.passive_coins} monedas acumuladas`
                : "Vacía · plantar cuesta 10 monedas";
            card.append(sprout, title, details);
            if (pot.plant_key) {
                addActionButton(card, "💧 Regar", () => gardenAction(pot.slot_id, "water"));
                addActionButton(card, "🌿 Abonar", () => gardenAction(pot.slot_id, "fertilize"));
                const harvest = addActionButton(card, "🪙 Cosechar", () => gardenAction(pot.slot_id, "harvest"));
                harvest.disabled = Number(pot.happiness) < 50;
            } else {
                addActionButton(card, "🌱 Plantar", () => gardenAction(pot.slot_id, "plant"));
            }
            grid.append(card);
        }
        panelContent.append(grid);
        return;
    }
    if (kind === "tree") {
        const card = document.createElement("article");
        card.className = "tree-card";
        const height = document.createElement("img");
        height.className = "tree-height";
        height.src = assets.getSource("tree_of_wisdom.png")?.src ?? "";
        height.alt = "Árbol de la Sabiduría";
        const title = document.createElement("strong");
        title.textContent = `El Árbol Sabio mide ${data.height} metros`;
        const description = document.createElement("p");
        const unlocked = data.upgrades.map((key) => data.upgrade_names[key]);
        description.textContent = unlocked.length ? `Mejoras: ${unlocked.join(" · ")}` : "Usa abono de la tienda para hacerlo crecer y desbloquear mejoras permanentes.";
        card.append(height, title, description);
        const feed = addActionButton(
            card,
            data.fertilizer_available > 0 ? `🌿 Dar abono (${data.fertilizer_available})` : "Sin abono · compra en tienda",
            feedTree,
        );
        feed.disabled = data.height >= 12 || data.fertilizer_available < 1;
        if (data.next_upgrade_at) {
            const next = document.createElement("small");
            next.textContent = `Próxima mejora: ${data.next_upgrade_at} metros`;
            card.append(next);
        }
        panelContent.append(card);
        return;
    }

    const description = document.createElement("p");
    description.className = "dialog-copy";
    description.textContent = `Monedas disponibles: ${data.coins}. Compra semillas y suministros para tu jardín.`;
    const list = document.createElement("div");
    list.className = "shop-list";
    for (const [key, item] of Object.entries(data.items)) {
        const row = document.createElement("article");
        row.className = "shop-item";
        const info = document.createElement("div");
        const name = document.createElement("strong");
        name.textContent = item.name;
        const price = document.createElement("small");
        price.textContent = `${item.price} monedas`;
        info.append(name, price);
        const buy = addActionButton(row, "Comprar", () => buyItem(key));
        buy.setAttribute("aria-label", `Comprar ${item.name} por ${item.price} monedas`);
        buy.disabled = data.coins < item.price;
        row.prepend(info);
        list.append(row);
    }
    panelContent.append(description, list);
}

function addActionButton(parent, label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", action);
    parent.append(button);
    return button;
}

async function openPanel(kind) {
    const titles = { garden: "Jardín Zen", tree: "Árbol Sabio", shop: "Tienda del Jardín" };
    resumeAfterDialog = game.state === "playing";
    if (resumeAfterDialog) game.togglePause();
    panelTitle.textContent = titles[kind];
    panelContent.textContent = "Cargando...";
    dialog.showModal();
    try {
        const endpoint = kind === "garden" ? "api/zen" : kind === "tree" ? "api/tree" : "api/shop";
        updateLevelPanel(kind, await request(endpoint));
    } catch (error) {
        panelContent.textContent = error instanceof Error ? error.message : "No se pudo cargar el sistema.";
    }
}

async function gardenAction(slot, action) {
    try {
        const state = await post("api/zen", { slot, action });
        updateLevelPanel("garden", state);
        playerData = await request("api/player");
        game.player = playerData;
        showToast(action === "harvest" ? "Cosecha lista: +40 monedas." : "El brote está más feliz.");
    } catch (error) {
        showToast(error instanceof Error ? error.message : "No se pudo cuidar el brote.");
    }
}

async function feedTree() {
    try {
        const tree = await post("api/tree", { action: "feed" });
        updateLevelPanel("tree", tree);
        playerData = await request("api/player");
        game.player = playerData;
        showToast("El Árbol Sabio ha crecido.");
    } catch (error) {
        showToast(error instanceof Error ? error.message : "No se pudo alimentar al árbol.");
    }
}

async function buyItem(item) {
    try {
        const shop = await post("api/shop", { item });
        updateLevelPanel("shop", shop);
        playerData = await request("api/player");
        game.player = playerData;
        showToast("Compra realizada. ¡Gracias, mi amigo!");
    } catch (error) {
        showToast(error instanceof Error ? error.message : "No se pudo completar la compra.");
    }
}

const assets = await new AssetLoader().load();
game = new Game(canvas, {
    assets,
    sound,
    onResources: updateResources,
    onStatus: setStatus,
    onFinish: finishLevel,
    onOpenPanel: openPanel,
    onSelectLevel: startLevel,
    onRestart: restartLevel,
    onPlayLevel: (seeds) => {
        if (!preparedLevel || !playerData || !treeData) throw new Error("No se preparó el nivel antes de jugar.");
        game.load(preparedLevel.level, preparedLevel.progress, playerData, treeData, seeds);
    },
    isMusicEnabled: () => sound.musicEnabled,
    onToggleMusic: () => sound.toggleMusic(),
    getDefaultTurbo: () => Number(localStorage.getItem("game.defaultTurbo") ?? 1),
    getDefaultFps: () => localStorage.getItem("game.showFps") === "true",
    onFpsChange: (enabled) => localStorage.setItem("game.showFps", String(enabled)),
    onToggleDefaultTurbo: () => {
        const current = Number(localStorage.getItem("game.defaultTurbo") ?? 1);
        localStorage.setItem("game.defaultTurbo", current === 1 ? "2" : "1");
    },
});

document.querySelector("#dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
    if (resumeAfterDialog && game.state === "paused") game.togglePause();
    resumeAfterDialog = false;
});
window.addEventListener("beforeunload", () => game.destroy(), { once: true });

try {
    const [player, currentLevelData, tree] = await Promise.all([
        request("api/player"),
        request("api/levels"),
        request("api/tree"),
    ]);
    playerData = player;
    progressData = currentLevelData.progress;
    treeData = tree;
    game.player = player;
    game.progress = progressData;
    campaignComplete = progressData.campaign_complete;
} catch (error) {
    setStatus(error instanceof Error ? error.message : "No se pudo cargar el progreso.");
    showToast("No se pudo conectar con la partida.");
}
