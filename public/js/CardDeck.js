import { Plant } from "./Plant.js";

export class CardDeck {
    constructor(container, onSelect) {
        this.container = container;
        this.onSelect = onSelect;
        this.cards = [];
        this.selected = null;
        this.cooldowns = new Map();
        this.cooldownMultiplier = 1;
        this.slotLimit = 6;
    }

    setPlants(plantKeys, slotLimit = this.slotLimit) {
        const standard = ["sunflower", "peashooter"];
        this.slotLimit = Math.max(2, slotLimit);
        this.cards = [...new Set([...standard, ...plantKeys])]
            .filter((key) => Plant.TYPES[key])
            .slice(0, this.slotLimit);
        this.render();
    }

    render(suns = 0, time = performance.now()) {
        this.container.replaceChildren();
        for (const key of this.cards) {
            const item = Plant.TYPES[key];
            const button = document.createElement("button");
            button.type = "button";
            const remaining = Math.max(0, (this.cooldowns.get(key) ?? 0) - time);
            button.className = `seed-card${this.selected === key ? " selected" : ""}${remaining > 0 ? " cooling" : ""}`;
            if (remaining > 0) {
                const fill = remaining / 50;
                button.style.background = `linear-gradient(to top, #9bad8c ${fill}%, #fffef5 ${fill}%)`;
            }
            button.dataset.plant = key;
            button.setAttribute("aria-label", `${item.name}, cuesta ${item.cost} soles`);
            button.disabled = suns < item.cost || remaining > 0;
            const costLabel = remaining > 0 ? `${(remaining / 1000).toFixed(1)} s` : `☀ ${item.cost}`;
            button.innerHTML = `<span class="plant-icon" aria-hidden="true">${item.icon}</span><span class="plant-name">${item.name}</span><span class="plant-cost">${costLabel}</span>`;
            button.addEventListener("click", () => {
                this.selected = this.selected === key ? null : key;
                this.onSelect(this.selected);
                this.render(suns);
            });
            this.container.append(button);
        }
        this.lastRenderedAt = time;
    }

    select(key) {
        this.selected = key;
    }

    setCooldownMultiplier(multiplier) {
        this.cooldownMultiplier = multiplier;
    }

    markUsed(key) {
        this.cooldowns.set(key, performance.now() + 5000 * this.cooldownMultiplier);
    }
}
