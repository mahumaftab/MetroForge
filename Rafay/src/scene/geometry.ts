import * as THREE from "three";
import type { AreaFeature, BuildingFeature, RoadFeature, Vec2 } from "../types";

export type RGB = [number, number, number];

function appendBuilding(
  b: BuildingFeature,
  positions: number[],
  colors: number[] | null,
  color: RGB | null,
): number {
  const ring = b.footprint;
  const n = ring.length;
  const base = b.base;
  const top = b.height;
  let tris = 0;

  const pushVert = (x: number, y: number, z: number) => {
    positions.push(x, y, z);
    if (colors && color) colors.push(color[0], color[1], color[2]);
  };

  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % n];
    pushVert(a[0], base, a[1]);
    pushVert(c[0], base, c[1]);
    pushVert(c[0], top, c[1]);
    pushVert(a[0], base, a[1]);
    pushVert(c[0], top, c[1]);
    pushVert(a[0], top, a[1]);
    tris += 2;
  }

  const contour = ring.map((p) => new THREE.Vector2(p[0], p[1]));
  let faces: number[][] = [];
  try {
    faces = THREE.ShapeUtils.triangulateShape(contour, []);
  } catch {
    faces = [];
  }
  for (const f of faces) {
    const p0 = ring[f[0]];
    const p1 = ring[f[1]];
    const p2 = ring[f[2]];
    pushVert(p0[0], top, p0[1]);
    pushVert(p1[0], top, p1[1]);
    pushVert(p2[0], top, p2[1]);
    tris += 1;
  }

  return tris;
}

export interface MergedBuildings {
  geometry: THREE.BufferGeometry;

  triEnds: number[];
}

export function buildMergedBuildings(
  buildings: BuildingFeature[],
  colorFor: (b: BuildingFeature) => RGB,
): MergedBuildings {
  const positions: number[] = [];
  const colors: number[] = [];
  const triEnds: number[] = [];
  let triTotal = 0;

  for (const b of buildings) {
    triTotal += appendBuilding(b, positions, colors, colorFor(b));
    triEnds.push(triTotal);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return { geometry, triEnds };
}

export function buildSingleBuilding(b: BuildingFeature): THREE.BufferGeometry {
  const positions: number[] = [];
  appendBuilding(b, positions, null, null);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildingIndexForTriangle(triEnds: number[], faceIndex: number): number {
  let lo = 0;
  let hi = triEnds.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (faceIndex < triEnds[mid]) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

function appendRibbon(path: Vec2[], width: number, y: number, positions: number[]): number {
  const n = path.length;
  if (n < 2) return 0;
  const hw = width / 2;
  const left: Vec2[] = [];
  const right: Vec2[] = [];

  for (let i = 0; i < n; i++) {
    let dx: number;
    let dz: number;
    if (i === 0) {
      dx = path[1][0] - path[0][0];
      dz = path[1][1] - path[0][1];
    } else if (i === n - 1) {
      dx = path[n - 1][0] - path[n - 2][0];
      dz = path[n - 1][1] - path[n - 2][1];
    } else {
      dx = path[i + 1][0] - path[i - 1][0];
      dz = path[i + 1][1] - path[i - 1][1];
    }
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * hw;
    const pz = (dx / len) * hw;
    const [x, z] = path[i];
    left.push([x + px, z + pz]);
    right.push([x - px, z - pz]);
  }

  for (let i = 0; i < n - 1; i++) {
    const l0 = left[i];
    const l1 = left[i + 1];
    const r0 = right[i];
    const r1 = right[i + 1];
    positions.push(l0[0], y, l0[1], r0[0], y, r0[1], r1[0], y, r1[1]);
    positions.push(l0[0], y, l0[1], r1[0], y, r1[1], l1[0], y, l1[1]);
  }
  return (n - 1) * 2;
}

export function buildRoadsGeometry(roads: RoadFeature[], y: number): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const r of roads) appendRibbon(r.path, r.width, y, positions);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export interface IndexedRoads {
  geometry: THREE.BufferGeometry;

  triEnds: number[];
  roadIds: number[];
}

export function buildRoadsIndexed(roads: RoadFeature[], y: number): IndexedRoads {
  const positions: number[] = [];
  const triEnds: number[] = [];
  const roadIds: number[] = [];
  let triTotal = 0;
  for (const r of roads) {
    const tris = appendRibbon(r.path, r.width, y, positions);
    if (tris === 0) continue;
    triTotal += tris;
    triEnds.push(triTotal);
    roadIds.push(r.id);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return { geometry, triEnds, roadIds };
}

export function buildAreaGeometry(areas: AreaFeature[], y: number): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const a of areas) {
    const ring = a.polygon;
    const contour = ring.map((p) => new THREE.Vector2(p[0], p[1]));
    let faces: number[][] = [];
    try {
      faces = THREE.ShapeUtils.triangulateShape(contour, []);
    } catch {
      faces = [];
    }
    for (const f of faces) {
      const p0 = ring[f[0]];
      const p1 = ring[f[1]];
      const p2 = ring[f[2]];
      positions.push(p0[0], y, p0[1], p1[0], y, p1[1], p2[0], y, p2[1]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
