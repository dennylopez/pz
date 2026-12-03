import { Plant } from "./Plant.js";

export class PotatoMine extends Plant {
    constructor(row, column, grid, upgrades = []) {
        super("potato", row, column, grid, upgrades);
    }
}
