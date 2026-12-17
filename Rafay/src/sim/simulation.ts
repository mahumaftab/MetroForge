import type { Vec2 } from "../types";
import { RoadGraph } from "./graph";

export type SimKind = "pedestrian" | "traffic" | "evacuation";

export interface SimAgent {
  pts: Float32Array;
  cum: Float32Array;
  edges: Int32Array;
  total: number;
  speed: number;
  phase: number;
  start: number;
}

export interface DensityCell {
  x: number;
  z: number;
  value: number;
}

export interface Simulation {
  kind: SimKind;
  loop: boolean;
  agents: SimAgent[];
  duration: number;
  cellSize: number;
  density: DensityCell[] | null;
  edgeLoad: Float32Array | null;
  edgeLoadMax: number;
  evacCurve: { t: number; frac: number }[] | null;
  exits: Vec2[];
  stats: Record<string, string>;
}

const PED_SPEED = 1.35;
const CAR_SPEED = 11;
const EVAC_SPEED = 1.45;
const SAMPLES = 90;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeAgent(
  graph: RoadGraph,
  path: number[],
  speed: number,
  phase: number,
  start: number,
): SimAgent | null {
  if (path.length < 2) return null;
  const pts = new Float32Array(path.length * 2);
  const cum = new Float32Array(path.length);
  const edges = new Int32Array(path.length - 1);
  let acc = 0;
  for (let i = 0; i < path.length; i++) {
    const n = graph.nodes[path[i]];
    pts[i * 2] = n.x;
    pts[i * 2 + 1] = n.z;
    if (i > 0) {
      const dx = pts[i * 2] - pts[(i - 1) * 2];
      const dz = pts[i * 2 + 1] - pts[(i - 1) * 2 + 1];
      acc += Math.hypot(dx, dz);
      edges[i - 1] = graph.edgeBetween(path[i - 1], path[i]);
    }
    cum[i] = acc;
  }
  if (acc < 5) return null;
  return { pts, cum, edges, total: acc, speed, phase, start };
}

export interface AgentSample {
  x: number;
  z: number;
  yaw: number;
  visible: boolean;
  edge: number;
}

export function sampleAgent(a: SimAgent, t: number, loop: boolean, out: AgentSample): void {
  let d: number;
  let forward = true;
  if (loop) {
    const period = (2 * a.total) / a.speed;
    let u = (t / period + a.phase) % 1;
    if (u < 0) u += 1;
    const tri = u < 0.5 ? u * 2 : 2 - u * 2;
    d = tri * a.total;
    forward = u < 0.5;
    out.visible = true;
  } else {
    const dt = t - a.start;
    if (dt <= 0) {
      out.visible = false;
      d = 0;
    } else {
      d = a.speed * dt;
      if (d >= a.total) {
        out.visible = false;
        d = a.total;
      } else {
        out.visible = true;
      }
    }
  }

  const cum = a.cum;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < d) lo = mid + 1;
    else hi = mid;
  }
  const seg = Math.max(1, lo);
  const d0 = cum[seg - 1];
  const d1 = cum[seg];
  const f = d1 > d0 ? (d - d0) / (d1 - d0) : 0;
  const x0 = a.pts[(seg - 1) * 2];
  const z0 = a.pts[(seg - 1) * 2 + 1];
  const x1 = a.pts[seg * 2];
  const z1 = a.pts[seg * 2 + 1];
  out.x = x0 + (x1 - x0) * f;
  out.z = z0 + (z1 - z0) * f;
  const dirX = forward ? x1 - x0 : x0 - x1;
  const dirZ = forward ? z1 - z0 : z0 - z1;
  out.yaw = Math.atan2(dirX, dirZ);
  out.edge = a.edges[seg - 1];
}

function buildDensity(agents: SimAgent[], loop: boolean, duration: number, radius: number, cell: number): DensityCell[] {
  const span = Math.ceil((radius * 2) / cell) + 2;
  const counts = new Float32Array(span * span);
  const origin = -radius - cell;
  const s: AgentSample = { x: 0, z: 0, yaw: 0, visible: false, edge: -1 };
  for (let k = 0; k < SAMPLES; k++) {
    const t = (k / (SAMPLES - 1)) * duration;
    for (const a of agents) {
      sampleAgent(a, t, loop, s);
      if (!s.visible) continue;
      const gx = Math.floor((s.x - origin) / cell);
      const gz = Math.floor((s.z - origin) / cell);
      if (gx < 0 || gz < 0 || gx >= span || gz >= span) continue;
      counts[gz * span + gx] += 1;
    }
  }
  let max = 0;
  for (let i = 0; i < counts.length; i++) max = Math.max(max, counts[i]);
  if (max === 0) return [];
  const cells: DensityCell[] = [];
  for (let gz = 0; gz < span; gz++) {
    for (let gx = 0; gx < span; gx++) {
      const v = counts[gz * span + gx];
      if (v <= 0) continue;
      cells.push({
        x: origin + (gx + 0.5) * cell,
        z: origin + (gz + 0.5) * cell,
        value: v / max,
      });
    }
  }
  return cells;
}

function buildEdgeLoad(
  agents: SimAgent[],
  loop: boolean,
  duration: number,
  edgeCount: number,
  mode: "avg" | "max",
): { load: Float32Array; max: number } {
  const accum = new Float32Array(edgeCount);
  const perStep = new Float32Array(edgeCount);
  const s: AgentSample = { x: 0, z: 0, yaw: 0, visible: false, edge: -1 };
  for (let k = 0; k < SAMPLES; k++) {
    const t = (k / (SAMPLES - 1)) * duration;
    perStep.fill(0);
    for (const a of agents) {
      sampleAgent(a, t, loop, s);
      if (!s.visible || s.edge < 0) continue;
      perStep[s.edge] += 1;
    }
    if (mode === "avg") {
      for (let e = 0; e < edgeCount; e++) accum[e] += perStep[e];
    } else {
      for (let e = 0; e < edgeCount; e++) accum[e] = Math.max(accum[e], perStep[e]);
    }
  }
  let max = 0;
  if (mode === "avg") {
    for (let e = 0; e < edgeCount; e++) {
      accum[e] /= SAMPLES;
      max = Math.max(max, accum[e]);
    }
  } else {
    for (let e = 0; e < edgeCount; e++) max = Math.max(max, accum[e]);
  }
  return { load: accum, max };
}

function buildEvacCurve(agents: SimAgent[], duration: number): { t: number; frac: number }[] {
  const curve: { t: number; frac: number }[] = [];
  const steps = 60;
  for (let k = 0; k <= steps; k++) {
    const t = (k / steps) * duration;
    let evacuated = 0;
    for (const a of agents) {
      if (a.start + a.total / a.speed <= t) evacuated += 1;
    }
    curve.push({ t, frac: agents.length ? evacuated / agents.length : 0 });
  }
  return curve;
}

export function buildPedestrianSim(graph: RoadGraph, count: number, radius: number, seed = 7): Simulation {
  const rng = mulberry32(seed);
  const agents: SimAgent[] = [];
  let maxPeriod = 0;
  let attempts = 0;
  while (agents.length < count && attempts < count * 6) {
    attempts++;
    const src = graph.randomNode(false, rng);
    const dst = graph.randomNode(false, rng);
    if (src === dst) continue;
    const path = graph.shortestPath(src, dst, false);
    if (!path) continue;
    const speed = PED_SPEED * (0.8 + rng() * 0.5);
    const a = makeAgent(graph, path, speed, rng(), 0);
    if (!a) continue;
    agents.push(a);
    maxPeriod = Math.max(maxPeriod, (2 * a.total) / a.speed);
  }
  const duration = Math.max(maxPeriod, 60);
  const cellSize = Math.max(18, Math.round((radius * 2) / 40));
  const density = buildDensity(agents, true, duration, radius, cellSize);
  return {
    kind: "pedestrian",
    loop: true,
    agents,
    duration,
    cellSize,
    density,
    edgeLoad: null,
    edgeLoadMax: 0,
    evacCurve: null,
    exits: [],
    stats: {
      Pedestrians: String(agents.length),
      "Avg route": `${Math.round(avgTotal(agents))} m`,
      "Walk network": `${graph.edges.filter((e) => e.walk).length} edges`,
    },
  };
}

export function buildTrafficSim(graph: RoadGraph, count: number, radius: number, seed = 11): Simulation {
  const rng = mulberry32(seed);
  const agents: SimAgent[] = [];
  let maxPeriod = 0;
  let attempts = 0;
  while (agents.length < count && attempts < count * 8) {
    attempts++;
    const src = graph.randomNode(true, rng);
    const dst = graph.randomNode(true, rng);
    if (src === dst) continue;
    const path = graph.shortestPath(src, dst, true);
    if (!path || path.length < 2) continue;
    const speed = CAR_SPEED * (0.75 + rng() * 0.6);
    const a = makeAgent(graph, path, speed, rng(), 0);
    if (!a) continue;
    agents.push(a);
    maxPeriod = Math.max(maxPeriod, (2 * a.total) / a.speed);
  }
  const duration = Math.max(maxPeriod, 60);
  const { load, max } = buildEdgeLoad(agents, true, duration, graph.edges.length, "avg");
  return {
    kind: "traffic",
    loop: true,
    agents,
    duration,
    cellSize: 0,
    density: null,
    edgeLoad: load,
    edgeLoadMax: max,
    evacCurve: null,
    exits: [],
    stats: {
      Vehicles: String(agents.length),
      "Avg route": `${Math.round(avgTotal(agents))} m`,
      "Road network": `${graph.edges.filter((e) => e.drive).length} edges`,
    },
  };
}

export function buildEvacuationSim(
  graph: RoadGraph,
  count: number,
  exits: Vec2[],
  radius: number,
  seed = 23,
): Simulation {
  const rng = mulberry32(seed);
  const exitNodes = exits.map((e) => graph.nearestNode(e[0], e[1], false, true)).filter((n) => n >= 0);
  const { dist, parent } = graph.multiSource(exitNodes, false);

  const agents: SimAgent[] = [];
  let attempts = 0;
  let maxArrival = 0;
  while (agents.length < count && attempts < count * 6) {
    attempts++;
    const src = graph.randomNode(false, rng);
    if (!isFinite(dist[src]) || dist[src] === 0) continue;

    const path: number[] = [];
    let v = src;
    let guard = 0;
    while (v >= 0 && guard++ < 5000) {
      path.push(v);
      if (dist[v] === 0) break;
      v = parent[v];
    }
    if (path.length < 2) continue;
    const speed = EVAC_SPEED * (0.85 + rng() * 0.4);
    const start = rng() * 25;
    const a = makeAgent(graph, path, speed, 0, start);
    if (!a) continue;
    agents.push(a);
    maxArrival = Math.max(maxArrival, start + a.total / a.speed);
  }
  const duration = Math.max(maxArrival * 1.05, 60);
  const { load, max } = buildEdgeLoad(agents, false, duration, graph.edges.length, "max");
  const evacCurve = buildEvacCurve(agents, duration);
  const evacTime = estimateEvacTime(evacCurve, duration);

  return {
    kind: "evacuation",
    loop: false,
    agents,
    duration,
    cellSize: 0,
    density: null,
    edgeLoad: load,
    edgeLoadMax: max,
    evacCurve,
    exits,
    stats: {
      People: String(agents.length),
      Exits: String(exits.length),
      "Clearance time": `${Math.round(evacTime)} s`,
      "Longest route": `${Math.round(maxTotal(agents))} m`,
    },
  };
}

function avgTotal(agents: SimAgent[]): number {
  if (!agents.length) return 0;
  return agents.reduce((s, a) => s + a.total, 0) / agents.length;
}
function maxTotal(agents: SimAgent[]): number {
  return agents.reduce((s, a) => Math.max(s, a.total), 0);
}
function estimateEvacTime(curve: { t: number; frac: number }[], duration: number): number {
  for (const p of curve) if (p.frac >= 0.95) return p.t;
  return duration;
}

export function autoExits(graph: RoadGraph, radius: number, count: number): Vec2[] {
  const candidates: Vec2[] = [
    [0, -radius],
    [radius, 0],
    [0, radius],
    [-radius, 0],
    [radius, -radius],
    [radius, radius],
    [-radius, radius],
    [-radius, -radius],
  ];
  const exits: Vec2[] = [];
  for (const c of candidates.slice(0, count)) {
    const n = graph.nearestNode(c[0], c[1], false, true);
    if (n >= 0) exits.push(graph.nodePos(n));
  }
  return exits;
}
