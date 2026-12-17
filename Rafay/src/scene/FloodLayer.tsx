import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";
import { computeFlood } from "../sim/flood";

const shallow = new THREE.Color("#8fd0ef");
const deep = new THREE.Color("#0a3566");
const tmp = new THREE.Color();

export function FloodLayer() {
  const terrain = useStore((s) => s.terrain);
  const waterLevel = useStore((s) => s.waterLevel);
  const activeModule = useStore((s) => s.activeModule);

  const geometry = useMemo(() => {
    if (!terrain) return null;
    const flood = computeFlood(terrain, waterLevel);
    if (!flood.cells.length) return null;
    const half = flood.cellSize / 2;
    const y = 0.18;
    const denom = Math.max(flood.maxDepth, 0.5);
    const positions: number[] = [];
    const colors: number[] = [];
    for (const cell of flood.cells) {
      tmp.copy(shallow).lerp(deep, Math.min(cell.depth / denom, 1));
      const quad = [
        [cell.x - half, cell.z - half],
        [cell.x + half, cell.z - half],
        [cell.x + half, cell.z + half],
        [cell.x - half, cell.z + half],
      ];
      for (const [i, j, k] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        for (const idx of [i, j, k]) {
          positions.push(quad[idx][0], y, quad[idx][1]);
          colors.push(tmp.r, tmp.g, tmp.b);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, [terrain, waterLevel]);

  if (!geometry || activeModule !== "flood") return null;

  return (
    <mesh geometry={geometry} renderOrder={1}>
      <meshBasicMaterial vertexColors transparent opacity={0.62} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}
