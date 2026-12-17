import { useMemo } from "react";
import * as THREE from "three";
import { useStore } from "../store/useStore";
import type { RoadGraph } from "../sim/graph";

const congestion = new THREE.Color();
const cLow = new THREE.Color("#2ecc71");
const cMid = new THREE.Color("#f4d03f");
const cHigh = new THREE.Color("#e74c3c");
const cHot = new THREE.Color("#ff3b30");
const cClosed = new THREE.Color("#ff2d55");

function scale(value: number): THREE.Color {

  if (value < 0.5) congestion.copy(cLow).lerp(cMid, value * 2);
  else congestion.copy(cMid).lerp(cHigh, (value - 0.5) * 2);
  return congestion;
}

interface EdgeStyle {
  show: boolean;
  color: THREE.Color;
}

function buildRibbons(
  graph: RoadGraph,
  styleFor: (edgeIdx: number) => EdgeStyle,
  width: number,
  y: number,
): THREE.BufferGeometry | null {
  const positions: number[] = [];
  const colors: number[] = [];
  const hw = width / 2;
  for (let e = 0; e < graph.edges.length; e++) {
    const style = styleFor(e);
    if (!style.show) continue;
    const edge = graph.edges[e];
    const a = graph.nodes[edge.a];
    const b = graph.nodes[edge.b];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * hw;
    const pz = (dx / len) * hw;
    const c = style.color;
    const quad = [
      [a.x + px, a.z + pz],
      [b.x + px, b.z + pz],
      [b.x - px, b.z - pz],
      [a.x - px, a.z - pz],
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
  if (!positions.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function NetworkOverlay() {
  const graph = useStore((s) => s.graph);
  const sim = useStore((s) => s.sim);
  const activeModule = useStore((s) => s.activeModule);
  const closedRoads = useStore((s) => s.closedRoads);

  const geometry = useMemo(() => {
    if (!graph) return null;

    if (activeModule === "scenario") {
      if (closedRoads.size === 0) return null;
      return buildRibbons(
        graph,
        (e) => ({ show: graph.closed[e], color: cClosed }),
        7,
        0.24,
      );
    }

    if (sim && sim.kind === activeModule && sim.edgeLoad && sim.edgeLoadMax > 0) {
      const load = sim.edgeLoad;
      const max = sim.edgeLoadMax;
      if (sim.kind === "evacuation") {
        return buildRibbons(
          graph,
          (e) => {
            const v = load[e] / max;
            return { show: v > 0.08, color: congestion.copy(cMid).lerp(cHot, v) };
          },
          6,
          0.22,
        );
      }
      return buildRibbons(
        graph,
        (e) => {
          const v = load[e] / max;
          return { show: v > 0.04, color: scale(v) };
        },
        6.5,
        0.2,
      );
    }

    return null;
  }, [graph, sim, activeModule, closedRoads]);

  if (!geometry) return null;

  return (
    <mesh geometry={geometry} renderOrder={2}>
      <meshBasicMaterial vertexColors transparent opacity={0.85} side={THREE.DoubleSide} />
    </mesh>
  );
}
