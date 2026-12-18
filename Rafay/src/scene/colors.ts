import * as THREE from "three";
import type { RGB } from "./geometry";

const A = new THREE.Color();
const B = new THREE.Color();

const BLD_STOPS = ["#9a9284", "#c7c2b7", "#e8edf5"];

export function buildingColor(height: number, maxHeight: number): RGB {
  const t = Math.pow(Math.min(height / Math.max(maxHeight, 1), 1), 0.65);
  const seg = Math.min(Math.floor(t * 2), 1);
  const lt = t * 2 - seg;
  A.set(BLD_STOPS[seg]);
  B.set(BLD_STOPS[seg + 1]);
  A.lerp(B, lt);
  return [A.r, A.g, A.b];
}

const SUN_STOPS = ["#27368a", "#2b93b4", "#8fcb4f", "#f7e63c"];

export function sunAccessColor(score: number): RGB {
  const s = Math.max(0, Math.min(1, score));
  const seg = Math.min(Math.floor(s * 3), 2);
  const t = s * 3 - seg;
  A.set(SUN_STOPS[seg]);
  B.set(SUN_STOPS[seg + 1]);
  A.lerp(B, t);
  return [A.r, A.g, A.b];
}

export function mixHex(hexA: string, hexB: string, t: number): THREE.Color {
  const c = new THREE.Color(hexA);
  c.lerp(new THREE.Color(hexB), Math.max(0, Math.min(1, t)));
  return c;
}
