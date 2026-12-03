export class Grid {
    static ROWS = 5;
    static COLUMNS = 9;
    static LEFT = 80;
    static TOP = 0;
    static WIDTH = 720;
    static HEIGHT = 500;

    constructor() {
        this.cellWidth = Grid.WIDTH / Grid.COLUMNS;
        this.cellHeight = Grid.HEIGHT / Grid.ROWS;
        this.occupied = Array.from({ length: Grid.ROWS }, () => Array(Grid.COLUMNS).fill(null));
    }

    cellAt(x, y) {
        if (x < Grid.LEFT || x >= Grid.LEFT + Grid.WIDTH || y < Grid.TOP || y >= Grid.TOP + Grid.HEIGHT) {
            return null;
        }
        return {
            column: Math.floor((x - Grid.LEFT) / this.cellWidth),
            row: Math.floor((y - Grid.TOP) / this.cellHeight),
        };
    }

    center(row, column) {
        return {
            x: Grid.LEFT + column * this.cellWidth + this.cellWidth / 2,
            y: Grid.TOP + row * this.cellHeight + this.cellHeight / 2,
        };
    }

    get(row, column) {
        return this.occupied[row]?.[column] ?? null;
    }

    place(plant) {
        if (this.get(plant.row, plant.column)) return false;
        this.occupied[plant.row][plant.column] = plant;
        return true;
    }

    remove(plant) {
        if (this.get(plant.row, plant.column) === plant) {
            this.occupied[plant.row][plant.column] = null;
        }
    }

    plants() {
        return this.occupied.flat().filter(Boolean);
    }
}
