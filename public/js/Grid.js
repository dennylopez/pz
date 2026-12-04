export const LAWN_BOUNDS = Object.freeze({
    0: Object.freeze({ left: 185, top: 118, width: 600, height: 350, rows: 5, roofSlope: 0 }),
    1: Object.freeze({ left: 185, top: 118, width: 600, height: 350, rows: 5, roofSlope: 0 }),
    2: Object.freeze({ left: 185, top: 118, width: 600, height: 350, rows: 6, roofSlope: 0 }),
    3: Object.freeze({ left: 185, top: 118, width: 600, height: 350, rows: 5, roofSlope: 0 }),
    4: Object.freeze({ left: 185, top: 118, width: 600, height: 350, rows: 5, roofSlope: -32 }),
});

export class Grid {
    static ROWS = 5;
    static COLUMNS = 9;

    constructor(worldIndex = 0) {
        this.worldIndex = worldIndex;
        this.rows = LAWN_BOUNDS[worldIndex]?.rows ?? Grid.ROWS;
        this.columns = Grid.COLUMNS;
        Object.assign(this, LAWN_BOUNDS[worldIndex] ?? LAWN_BOUNDS[0]);
        this.cellWidth = this.width / this.columns;
        this.cellHeight = this.height / this.rows;
        this.occupied = Array.from({ length: this.rows }, () => Array(this.columns).fill(null));
        this.surfaces = Array.from({ length: this.rows }, () => Array(this.columns).fill(null));
    }

    rowGroundY(row, x = this.left + this.width / 2) {
        const slopeOffset = this.roofSlope * ((x - this.left) / this.width - 0.5);
        return this.top + (row + 1) * this.cellHeight + slopeOffset;
    }

    rowCenterY(row, x = this.left + this.width / 2) {
        return this.rowGroundY(row, x) - this.cellHeight / 2;
    }

    cellCenter(row, column) {
        const x = this.left + column * this.cellWidth + this.cellWidth / 2;
        return { x, y: this.rowCenterY(row, x) };
    }

    cellAt(x, y) {
        if (x < this.left || x >= this.left + this.width) return null;
        const row = Math.floor((y - this.top - this.roofSlope * ((x - this.left) / this.width - 0.5)) / this.cellHeight);
        if (row < 0 || row >= this.rows) return null;
        return {
            column: Math.floor((x - this.left) / this.cellWidth),
            row,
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
