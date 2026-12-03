import { Zombie } from "./Zombie.js";

export class PoleVaultingZombie extends Zombie {
    constructor(row, level, speedMultiplier, hpMultiplier) {
        super(row, level, "pole", speedMultiplier, hpMultiplier);
    }
}
