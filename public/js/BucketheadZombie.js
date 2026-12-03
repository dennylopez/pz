import { Zombie } from "./Zombie.js";

export class BucketheadZombie extends Zombie {
    constructor(row, level, speedMultiplier, hpMultiplier, assets = null, laneHeight = 100) {
        super(row, level, "bucket", speedMultiplier, hpMultiplier, assets, laneHeight);
    }
}
