import type { LatLon } from "../types";
import { unproject } from "./geo";

export interface TerrainGrid {

  values: Float32Array;
  n: number;
  radius: number;
  min: number;
  max: number;

  cell: number;
}

const ENDPOINT = "https://api.open-meteo.com/v1/elevation";

async function fetchBatch(lats: number[], lons: number[], signal?: AbortSignal): Promise<number[]> {
  const url = `${ENDPOINT}?latitude=${lats.join(",")}&longitude=${lons.join(",")}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Elevation service responded ${res.status}`);
  const json = (await res.json()) as { elevation?: number[] };
  if (!json.elevation) throw new Error("Elevation service returned no data.");
  return json.elevation;
}

export async function fetchTerrainGrid(
  center: LatLon,
  radius: number,
  n = 22,
  signal?: AbortSignal,
): Promise<TerrainGrid> {
  const lats: number[] = [];
  const lons: number[] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = -radius + (i / (n - 1)) * 2 * radius;
      const z = -radius + (j / (n - 1)) * 2 * radius;
      const ll = unproject(x, z, center);
      lats.push(Number(ll.lat.toFixed(5)));
      lons.push(Number(ll.lon.toFixed(5)));
    }
  }

  const values = new Float32Array(n * n);
  const BATCH = 100;
  for (let start = 0; start < lats.length; start += BATCH) {
    const bl = lats.slice(start, start + BATCH);
    const bn = lons.slice(start, start + BATCH);
    const elev = await fetchBatch(bl, bn, signal);
    for (let k = 0; k < elev.length; k++) values[start + k] = elev[k];
  }

  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!isFinite(min)) {
    min = 0;
    max = 0;
  }

  return { values, n, radius, min, max, cell: (2 * radius) / (n - 1) };
}
