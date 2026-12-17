import type { BBox, LatLon, Vec2 } from "../types";

const DEG = Math.PI / 180;

export function metersPerDegree(lat: number): { latM: number; lonM: number } {
  const latM =
    111132.92 -
    559.82 * Math.cos(2 * lat * DEG) +
    1.175 * Math.cos(4 * lat * DEG) -
    0.0023 * Math.cos(6 * lat * DEG);
  const lonM =
    111412.84 * Math.cos(lat * DEG) -
    93.5 * Math.cos(3 * lat * DEG) +
    0.118 * Math.cos(5 * lat * DEG);
  return { latM, lonM };
}

export function project(lat: number, lon: number, center: LatLon): Vec2 {
  const { latM, lonM } = metersPerDegree(center.lat);
  const x = (lon - center.lon) * lonM;
  const z = -(lat - center.lat) * latM;
  return [x, z];
}

export function unproject(x: number, z: number, center: LatLon): LatLon {
  const { latM, lonM } = metersPerDegree(center.lat);
  return {
    lat: center.lat - z / latM,
    lon: center.lon + x / lonM,
  };
}

export function bboxFromCenter(center: LatLon, radius: number): BBox {
  const { latM, lonM } = metersPerDegree(center.lat);
  const dLat = radius / latM;
  const dLon = radius / lonM;
  return {
    south: center.lat - dLat,
    north: center.lat + dLat,
    west: center.lon - dLon,
    east: center.lon + dLon,
  };
}

export function signedArea(ring: Vec2[]): number {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % n];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
}

export function polygonArea(ring: Vec2[]): number {
  return Math.abs(signedArea(ring));
}

export function normalizeRing(ring: Vec2[]): Vec2[] {
  if (ring.length < 2) return ring;
  const out = ring.slice();
  const first = out[0];
  const last = out[out.length - 1];
  if (Math.abs(first[0] - last[0]) < 1e-6 && Math.abs(first[1] - last[1]) < 1e-6) {
    out.pop();
  }
  if (signedArea(out) < 0) out.reverse();
  return out;
}

export function ringCentroid(ring: Vec2[]): Vec2 {
  let x = 0;
  let z = 0;
  for (const [px, pz] of ring) {
    x += px;
    z += pz;
  }
  return [x / ring.length, z / ring.length];
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
