import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";

const HEAT = ["#1d3fb0", "#2b93b4", "#8fcb4f", "#f7e63c", "#e8532b"].map((h) => new THREE.Color(h));
const tmp = new THREE.Color();

function heat(v: number): THREE.Color {
  const s = Math.max(0, Math.min(1, v));
  const seg = Math.min(Math.floor(s * 4), 3);
  const t = s * 4 - seg;
  return tmp.copy(HEAT[seg]).lerp(HEAT[seg + 1], t);
}

export function DensityHeatmap() {
  const sim = useStore((s) => s.sim);
  const activeModule = useStore((s) => s.activeModule);

  const geometry = useMemo(() => {
    if (!sim || sim.kind !== "pedestrian" || !sim.density || !sim.density.length) return null;
    const half = sim.cellSize / 2;
    const y = 0.16;
    const positions: number[] = [];
    const colors: number[] = [];
    for (const cell of sim.density) {
      const c = heat(Math.pow(cell.value, 0.6));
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
          colors.push(c.r, c.g, c.b);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }, [sim, activeModule]);

  if (!geometry || activeModule !== "pedestrian") return null;

  return (
    <mesh geometry={geometry} renderOrder={1}>
      <meshBasicMaterial vertexColors transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}
