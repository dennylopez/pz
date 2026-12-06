import { Game } from "./Game.js?v=8";
import { SoundManager } from "./SoundManager.js?v=2";
import { AssetLoader } from "./AssetLoader.js?v=3";

const API_BASE = window.location.pathname.replace(/\/index\.php$/, "").replace(/\/$/, "");
const apiUrl = (endpoint) => `${API_BASE || "."}/${endpoint.replace(/^\/+/, "")}`;
const canvas = document.querySelector("#game-canvas");
if (!(canvas instanceof HTMLCanvasElement)) throw new Error("No se encontró el canvas de la partida.");
const statusMessage = document.querySelector("#game-status");
const toast = document.querySelector("#toast");
const sound = new SoundManager();
let game;
let currentLevel = 1;
let campaignComplete = false;
let toastTimer;
let playerData;
let treeData;
let progressData;
let preparedLevel;
let debugLevel = false;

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
    toast?.replaceChildren(message);
    toast?.classList.add("visible");
    if (!toast) return;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function setStatus(message) {
    statusMessage?.replaceChildren(message);
}

function updateResources(suns) {
    if (game) game.suns = suns;
}

async function startLevel(levelNumber, isDebug = false) {
    setStatus("Preparando el jardín...");
    try {
        debugLevel = isDebug;
        const debugQuery = isDebug ? "&debug=1" : "";
        const [levelData, player, tree] = await Promise.all([
            request(`api/levels?level=${encodeURIComponent(levelNumber)}${debugQuery}`),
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
        setStatus(`Nivel ${levelData.level.id} listo. Elige hasta 8 semillas.`);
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
    const debugQuery = debugLevel ? "&debug=1" : "";
    setStatus("Reiniciando el jardín...");
    try {
        const [levelData, player, tree] = await Promise.all([
            request(`api/levels?level=${encodeURIComponent(currentLevel)}${debugQuery}`),
            request("api/player"),
            request("api/tree"),
        ]);
        currentLevel = levelData.level.id;
        campaignComplete = levelData.progress.campaign_complete;
        playerData = player;
        treeData = tree;
        progressData = levelData.progress;
        preparedLevel = levelData;
        game.load(levelData.level, levelData.progress, player, tree, seeds, debugLevel);
    } catch (error) {
        setStatus(error instanceof Error ? error.message : "No se pudo reiniciar el nivel.");
        showToast("No se pudo reiniciar el nivel. Comprueba la conexión.");
    }
}

async function finishLevel(won, score) {
    if (debugLevel) {
        setStatus(won ? "Nivel de depuración completado; no se guardó el progreso." : "Derrota de depuración; no se guardó el progreso.");
        return;
    }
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

async function loadCanvasScreen(kind) {
    const endpoints = { garden: "api/zen", tree: "api/tree", shop: "api/shop" };
    game.panelLoading = true;
    game.panelError = "";
    try {
        game.panelData = await request(endpoints[kind]);
    } catch (error) {
        game.panelError = error instanceof Error ? error.message : "No se pudo cargar el sistema.";
        showToast(game.panelError);
    } finally {
        game.panelLoading = false;
    }
}

async function updateCanvasPanel(operation, successMessage, errorMessage) {
    if (game.panelLoading) return;
    game.panelLoading = true;
    game.panelError = "";
    try {
        game.panelData = await operation();
        playerData = await request("api/player");
        game.player = playerData;
        if (game.state === "tree") treeData = game.panelData;
        showToast(successMessage);
    } catch (error) {
        game.panelError = error instanceof Error ? error.message : errorMessage;
        showToast(game.panelError || errorMessage);
    } finally {
        game.panelLoading = false;
    }
}

function gardenAction(slot, action) {
    return updateCanvasPanel(
        () => post("api/zen", { slot, action }),
        action === "harvest" ? "Cosecha lista: +40 monedas." : "El brote está más feliz.",
        "No se pudo cuidar el brote.",
    );
}

function feedTree() {
    return updateCanvasPanel(
        () => post("api/tree", { action: "feed" }),
        "El Árbol Sabio ha crecido.",
        "No se pudo alimentar al árbol.",
    );
}

function buyItem(item) {
    return updateCanvasPanel(
        () => post("api/shop", { item }),
        "Compra realizada. ¡Gracias, mi amigo!",
        "No se pudo completar la compra.",
    );
}

function drawLoadingScreen(loaded, total) {
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#13231a";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#f6edcf";
    context.textAlign = "center";
    context.font = "bold 28px Georgia, serif";
    context.fillText("Preparando el jardín…", canvas.width / 2, canvas.height / 2 - 18);
    context.fillStyle = "#49643d";
    context.fillRect(canvas.width / 2 - 150, canvas.height / 2 + 12, 300, 12);
    context.fillStyle = "#a9c876";
    context.fillRect(canvas.width / 2 - 150, canvas.height / 2 + 12, 300 * loaded / total, 12);
}

drawLoadingScreen(0, 1);
const assets = await new AssetLoader(drawLoadingScreen).load();
game = new Game(canvas, {
    assets,
    sound,
    onResources: updateResources,
    onStatus: setStatus,
    onFinish: finishLevel,
    onOpenCanvasScreen: loadCanvasScreen,
    onGardenAction: gardenAction,
    onFeedTree: feedTree,
    onBuyItem: buyItem,
    onSelectLevel: startLevel,
    onRestart: restartLevel,
    onPlayLevel: (seeds) => {
        if (!preparedLevel || !playerData || !treeData) throw new Error("No se preparó el nivel antes de jugar.");
        game.load(preparedLevel.level, preparedLevel.progress, playerData, treeData, seeds, debugLevel);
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
