import { Zombie } from "./Zombie.js";

export class BucketheadZombie extends Zombie {
    constructor(row, level, speedMultiplier, hpMultiplier) {
        super(row, level, "bucket", speedMultiplier, hpMultiplier);
    }
}
