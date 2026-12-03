export class Grid {
    static ROWS = 5;
    static COLUMNS = 9;
    static LEFT = 80;
    static TOP = 0;
    static WIDTH = 720;
    static HEIGHT = 500;

    constructor(worldIndex = 0) {
        this.worldIndex = worldIndex;
        this.rows = worldIndex === 2 ? 6 : Grid.ROWS;
        this.columns = Grid.COLUMNS;
        this.left = Grid.LEFT;
        this.width = Grid.WIDTH;
        this.top = Grid.TOP;
        this.height = Grid.HEIGHT;
        this.cellWidth = this.width / this.columns;
        this.cellHeight = this.height / this.rows;
        this.occupied = Array.from({ length: this.rows }, () => Array(this.columns).fill(null));
        this.surfaces = Array.from({ length: this.rows }, () => Array(this.columns).fill(null));
    }

    cellAt(x, y) {
        if (x < this.left || x >= this.left + this.width || y < this.top || y >= this.top + this.height) {
            return null;
        }
        return {
            column: Math.floor((x - this.left) / this.cellWidth),
            row: Math.floor((y - this.top) / this.cellHeight),
        };
    }

    center(row, column) {
        return {
            x: this.left + column * this.cellWidth + this.cellWidth / 2,
            y: this.top + row * this.cellHeight + this.cellHeight / 2,
        };
    }

    get(row, column) {
        return this.occupied[row]?.[column] ?? null;
    }

    getSurface(row, column) {
        return this.surfaces[row]?.[column] ?? null;
    }

    isWaterLane(row) {
        return this.worldIndex === 2 && (row === 2 || row === 3);
    }

    place(plant) {
        if (plant.type === "lilypad" || plant.type === "flowerpot") {
            if (this.getSurface(plant.row, plant.column)) return false;
            this.surfaces[plant.row][plant.column] = plant;
            return true;
        }
        if (this.get(plant.row, plant.column)) return false;
        this.occupied[plant.row][plant.column] = plant;
        return true;
    }

    remove(plant) {
        if (this.getSurface(plant.row, plant.column) === plant) {
            this.surfaces[plant.row][plant.column] = null;
        } else if (this.get(plant.row, plant.column) === plant) {
            this.occupied[plant.row][plant.column] = null;
        }
    }

    plants() {
        return [...this.surfaces.flat(), ...this.occupied.flat()].filter(Boolean);
    }
}
