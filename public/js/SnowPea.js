import { Plant } from "./Plant.js";

export class SnowPea extends Plant {
    constructor(row, column, grid, upgrades = []) {
        super("snowpea", row, column, grid, upgrades);
    }
}
