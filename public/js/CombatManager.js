import { BALANCE } from "./balance.js?v=1";

export class CombatManager {
    update(game, dt) {
        for (const pea of game.peas) {
            pea.update(dt, game.logicalWidth);
            const target = game.zombies.find(
                (zombie) => !zombie.dead && zombie.row === pea.row && Math.abs(zombie.x - pea.x) < 19,
            );
            if (target) {
                target.takeDamage(pea.damage, pea.frozen, pea.slowBonus);
                if (target.dead) {
                    game.particles.burst(target.x, target.y, target.color, target.kind === "basic" ? 9 : 18);
                    if (target.kind === "cone" || target.kind === "bucket") {
                        game.particles.burst(target.x, target.y - 20, target.kind === "cone" ? "#ee8d31" : "#b8c2c7", 9);
                    }
                }
                game.particles.burstDirectional(
                    target.x,
                    target.y - 14,
                    pea.frozen ? "#9deaff" : "#7ad64d",
                    8,
                    -1,
                );
                pea.dead = true;
                game.addScore(target.dead ? 100 : 10);
                game.sound.playImpact?.();
            }
        }
        game.peas = game.peas.filter((pea) => !pea.dead);

        for (const plant of game.grid.plants()) {
            if (plant.type === "cherrybomb" && plant.age >= BALANCE.plants.cherrybomb.fuseTime && plant.health > 0) {
                for (const target of game.zombies) {
                    if (target.dead || Math.abs(target.row - plant.row) > 1 || Math.abs(target.x - plant.x) > 115) continue;
                    target.takeDamage(BALANCE.plants.cherrybomb.damage);
                    game.particles.burst(target.x, target.y, "#f36a35", 20);
                    game.addScore(100);
                }
                plant.health = 0;
                game.sound.playPop();
                continue;
            }
            if (plant.type !== "chomper" || plant.cooldown > 0) continue;
            const target = game.zombies.find((zombie) =>
                !zombie.dead
                && zombie.row === plant.row
                && zombie.x >= plant.x - 24
                && zombie.x <= plant.x + 42,
            );
            if (!target) continue;
            target.takeDamage(plant.definition.damage);
            plant.cooldown = plant.definition.digestionTime;
            plant.setState("DIGESTING");
            game.particles.burst(target.x, target.y, target.color, 16);
            game.addScore(100);
            game.sound.playCrunch?.();
        }

        for (const zombie of game.zombies) {
            if (zombie.dead) continue;
            const plant = game.grid.get(zombie.row, this.columnForX(game, zombie.x));
            if (plant && Math.abs(plant.x - zombie.x) < 25) {
                if (zombie.kind === "pole" && !zombie.jumped) {
                    zombie.jumped = true;
                    zombie.x = plant.x - 44;
                    zombie.state = "WALKING";
                    continue;
                }
                if (plant.type === "potato" && plant.armed) {
                    game.particles.burst(plant.x, plant.y, "#f5a43a", 26);
                    for (const nearby of game.zombies) {
                        if (!nearby.dead && nearby.row === plant.row && Math.abs(nearby.x - plant.x) < 100) {
                            nearby.takeDamage(BALANCE.plants.potato.damage);
                        }
                    }
                    plant.health = 0;
                    game.addScore(75);
                    game.sound.playPop();
                    continue;
                }
                zombie.state = "EATING";
                zombie.target = plant;
                plant.biteShake = Math.max(plant.biteShake, 0.14);
                if (zombie.attackTimer >= BALANCE.zombieBaseAttackInterval) {
                    plant.health -= zombie.attack;
                    zombie.attackTimer = 0;
                    game.particles.burst(plant.x + 8, plant.y, "#84bb61", 2);
                    game.sound.playCrunch?.();
                }
            } else if (zombie.state === "EATING") {
                zombie.state = "WALKING";
                zombie.target = null;
            }
        }
        for (const zombie of game.zombies) zombie.update(dt, game);
        for (const plant of game.grid.plants()) {
            if (plant.health <= 0) {
                plant.dead = true;
                game.grid.remove(plant);
                game.particles.burst(plant.x, plant.y, plant.definition.color, 12);
            }
        }
        game.zombies = game.zombies.filter((zombie) => !zombie.dead || zombie.dyingFor < 1.2);
    }

    columnForX(game, x) {
        const column = Math.floor((x - game.grid.left) / game.grid.cellWidth);
        return Math.max(0, Math.min(game.grid.constructor.COLUMNS - 1, column));
    }
}
