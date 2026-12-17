import type { TerrainGrid } from "../lib/terrain";

export interface FloodCell {
  x: number;
  z: number;
  depth: number;
}

export interface FloodResult {
  cells: FloodCell[];
  cellSize: number;
  waterElev: number;
  floodedFrac: number;
  maxDepth: number;
  relief: number;
}

function cellXZ(i: number, j: number, n: number, radius: number): [number, number] {
  return [-radius + (i / (n - 1)) * 2 * radius, -radius + (j / (n - 1)) * 2 * radius];
}

export function computeFlood(terrain: TerrainGrid, relLevel: number): FloodResult {
  const { values, n, radius, min, cell } = terrain;
  const waterElev = min + relLevel;
  const cells: FloodCell[] = [];
  let flooded = 0;
  let maxDepth = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const elev = values[j * n + i];
      const depth = waterElev - elev;
      if (depth > 0.02) {
        const [x, z] = cellXZ(i, j, n, radius);
        cells.push({ x, z, depth });
        flooded++;
        if (depth > maxDepth) maxDepth = depth;
      }
    }
  }
  return {
    cells,
    cellSize: cell * 1.05,
    waterElev,
    floodedFrac: flooded / (n * n),
    maxDepth,
    relief: terrain.max - terrain.min,
  };
}
