import { Plant } from "./Plant.js";

export class WallNut extends Plant {
    constructor(row, column, grid, upgrades = []) {
        super("wallnut", row, column, grid, upgrades);
    }
}
