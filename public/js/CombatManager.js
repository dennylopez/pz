export class CombatManager {
    update(game, dt) {
        for (const pea of game.peas) {
            pea.update(dt, game.canvas.width);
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
                game.particles.burst(pea.x, pea.y, pea.frozen ? "#9deaff" : "#7ad64d", 3);
                pea.dead = true;
                game.addScore(target.dead ? 100 : 10);
            }
        }
        game.peas = game.peas.filter((pea) => !pea.dead);

        for (const zombie of game.zombies) {
            if (zombie.dead) continue;
            const plant = game.grid.get(zombie.row, this.columnForX(game, zombie.x));
            if (plant && Math.abs(plant.x - zombie.x) < 25) {
                if (zombie.kind === "pole" && !zombie.jumped) {
                    zombie.jumped = true;
                    zombie.x = plant.x - 44;
                    zombie.state = "walk";
                    continue;
                }
                if (plant.type === "potato" && plant.armed) {
                    game.particles.burst(plant.x, plant.y, "#f5a43a", 26);
                    for (const nearby of game.zombies) {
                        if (!nearby.dead && nearby.row === plant.row && Math.abs(nearby.x - plant.x) < 100) {
                            nearby.takeDamage(700);
                        }
                    }
                    plant.health = 0;
                    game.addScore(75);
                    game.sound.playPop();
                    continue;
                }
                zombie.state = "eat";
                zombie.target = plant;
                if (zombie.attackTimer >= 0.75) {
                    plant.health -= zombie.attack;
                    zombie.attackTimer = 0;
                    game.particles.burst(plant.x + 8, plant.y, "#84bb61", 2);
                }
            } else if (zombie.state === "eat") {
                zombie.state = "walk";
                zombie.target = null;
            }
        }

        for (const zombie of game.zombies) zombie.update(dt);
        for (const plant of game.grid.plants()) {
            if (plant.health <= 0) {
                plant.dead = true;
                game.grid.remove(plant);
                game.particles.burst(plant.x, plant.y, plant.definition.color, 12);
            }
        }
        game.zombies = game.zombies.filter((zombie) => !zombie.dead || zombie.dyingFor < 0.55);
    }

    columnForX(game, x) {
        const column = Math.floor((x - game.grid.constructor.LEFT) / game.grid.cellWidth);
        return Math.max(0, Math.min(game.grid.constructor.COLUMNS - 1, column));
    }
}
