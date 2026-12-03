import { Zombie } from "./Zombie.js";

export class PoleVaultingZombie extends Zombie {
    constructor(row, level, speedMultiplier, hpMultiplier, assets = null, laneHeight = 100) {
        super(row, level, "pole", speedMultiplier, hpMultiplier, assets, laneHeight);
    }
}
