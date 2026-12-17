import type { RoadFeature, Vec2 } from "../types";

export interface GraphNode {
  x: number;
  z: number;
}

export interface GraphEdge {
  a: number;
  b: number;
  len: number;
  kind: string;
  walk: boolean;
  drive: boolean;
  roadId: number;
}

export interface Neighbor {
  to: number;
  edge: number;
}

const DRIVE_KINDS = new Set([
  "motorway",
  "motorway_link",
  "trunk",
  "trunk_link",
  "primary",
  "primary_link",
  "secondary",
  "secondary_link",
  "tertiary",
  "tertiary_link",
  "residential",
  "unclassified",
  "living_street",
  "service",
  "road",
]);

const NON_WALK = new Set(["motorway", "motorway_link", "trunk", "trunk_link"]);

const CELL = 25;

export class RoadGraph {
  nodes: GraphNode[] = [];
  edges: GraphEdge[] = [];
  adjacency: Neighbor[][] = [];

  closed: boolean[] = [];

  private nodeKey = new Map<string, number>();
  private grid = new Map<string, number[]>();

  private keyOf(x: number, z: number): string {

    return `${Math.round(x / 1.5)}_${Math.round(z / 1.5)}`;
  }

  private cellKey(x: number, z: number): string {
    return `${Math.floor(x / CELL)}_${Math.floor(z / CELL)}`;
  }

  private addNode(x: number, z: number): number {
    const k = this.keyOf(x, z);
    const existing = this.nodeKey.get(k);
    if (existing !== undefined) return existing;
    const id = this.nodes.length;
    this.nodes.push({ x, z });
    this.adjacency.push([]);
    this.nodeKey.set(k, id);
    const ck = this.cellKey(x, z);
    const bucket = this.grid.get(ck);
    if (bucket) bucket.push(id);
    else this.grid.set(ck, [id]);
    return id;
  }

  private addEdge(a: number, b: number, kind: string, roadId: number): void {
    if (a === b) return;
    const na = this.nodes[a];
    const nb = this.nodes[b];
    const len = Math.hypot(na.x - nb.x, na.z - nb.z);
    if (len < 0.5) return;
    const edge = this.edges.length;
    this.edges.push({
      a,
      b,
      len,
      kind,
      roadId,
      drive: DRIVE_KINDS.has(kind),
      walk: !NON_WALK.has(kind),
    });
    this.closed.push(false);
    this.adjacency[a].push({ to: b, edge });
    this.adjacency[b].push({ to: a, edge });
  }

  static build(roads: RoadFeature[]): RoadGraph {
    const g = new RoadGraph();
    for (const r of roads) {
      const path = r.path;
      let prev = -1;
      for (let i = 0; i < path.length; i++) {
        const [x, z] = path[i];
        const id = g.addNode(x, z);
        if (prev >= 0) g.addEdge(prev, id, r.kind, r.id);
        prev = id;
      }
    }
    return g;
  }

  nearestNode(x: number, z: number, needDrive = false, needWalk = false): number {
    let best = -1;
    let bestD = Infinity;
    const cx = Math.floor(x / CELL);
    const cz = Math.floor(z / CELL);
    for (let ring = 0; ring <= 8 && best < 0; ring++) {
      for (let dx = -ring; dx <= ring; dx++) {
        for (let dz = -ring; dz <= ring; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
          const bucket = this.grid.get(`${cx + dx}_${cz + dz}`);
          if (!bucket) continue;
          for (const id of bucket) {
            if (needDrive && !this.nodeHasKind(id, true)) continue;
            if (needWalk && !this.nodeHasKind(id, false)) continue;
            const n = this.nodes[id];
            const d = (n.x - x) ** 2 + (n.z - z) ** 2;
            if (d < bestD) {
              bestD = d;
              best = id;
            }
          }
        }
      }
    }
    return best;
  }

  private nodeHasKind(id: number, drive: boolean): boolean {
    for (const nb of this.adjacency[id]) {
      const e = this.edges[nb.edge];
      if (drive ? e.drive : e.walk) return true;
    }
    return false;
  }

  randomNode(drive: boolean, rng: () => number): number {
    for (let tries = 0; tries < 40; tries++) {
      const id = Math.floor(rng() * this.nodes.length);
      if (this.nodeHasKind(id, drive)) return id;
    }
    return Math.floor(rng() * this.nodes.length);
  }

  private passable(edgeIdx: number, drive: boolean): boolean {
    if (this.closed[edgeIdx]) return false;
    const e = this.edges[edgeIdx];
    return drive ? e.drive : e.walk;
  }

  shortestPath(src: number, dst: number, drive: boolean): number[] | null {
    if (src < 0 || dst < 0) return null;
    const n = this.nodes.length;
    const dist = new Float64Array(n).fill(Infinity);
    const prev = new Int32Array(n).fill(-1);
    dist[src] = 0;
    const heap = new MinHeap();
    heap.push(src, 0);
    while (heap.size) {
      const u = heap.pop();
      if (u === dst) break;
      const du = dist[u];
      for (const nb of this.adjacency[u]) {
        if (!this.passable(nb.edge, drive)) continue;
        const nd = du + this.edges[nb.edge].len;
        if (nd < dist[nb.to]) {
          dist[nb.to] = nd;
          prev[nb.to] = u;
          heap.push(nb.to, nd);
        }
      }
    }
    if (dist[dst] === Infinity) return null;
    const path: number[] = [];
    for (let v = dst; v >= 0; v = prev[v]) path.push(v);
    path.reverse();
    return path;
  }

  multiSource(sources: number[], drive: boolean): { dist: Float64Array; parent: Int32Array } {
    const n = this.nodes.length;
    const dist = new Float64Array(n).fill(Infinity);
    const parent = new Int32Array(n).fill(-1);
    const heap = new MinHeap();
    for (const s of sources) {
      if (s < 0) continue;
      dist[s] = 0;
      heap.push(s, 0);
    }
    while (heap.size) {
      const u = heap.pop();
      const du = dist[u];
      for (const nb of this.adjacency[u]) {
        if (!this.passable(nb.edge, drive)) continue;
        const nd = du + this.edges[nb.edge].len;
        if (nd < dist[nb.to]) {
          dist[nb.to] = nd;
          parent[nb.to] = u;
          heap.push(nb.to, nd);
        }
      }
    }
    return { dist, parent };
  }

  nodePos(id: number): Vec2 {
    const n = this.nodes[id];
    return [n.x, n.z];
  }

  edgeBetween(a: number, b: number): number {
    for (const nb of this.adjacency[a]) if (nb.to === b) return nb.edge;
    return -1;
  }

  applyClosedRoads(closedRoads: Set<number>): void {
    for (let e = 0; e < this.edges.length; e++) {
      this.closed[e] = closedRoads.has(this.edges[e].roadId);
    }
  }
}

class MinHeap {
  private ids: number[] = [];
  private pri: number[] = [];

  get size(): number {
    return this.ids.length;
  }

  push(id: number, p: number): void {
    this.ids.push(id);
    this.pri.push(p);
    let i = this.ids.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.pri[parent] <= this.pri[i]) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  pop(): number {
    const topId = this.ids[0];
    const lastId = this.ids.pop()!;
    const lastP = this.pri.pop()!;
    if (this.ids.length) {
      this.ids[0] = lastId;
      this.pri[0] = lastP;
      let i = 0;
      const n = this.ids.length;
      for (;;) {
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        let smallest = i;
        if (l < n && this.pri[l] < this.pri[smallest]) smallest = l;
        if (r < n && this.pri[r] < this.pri[smallest]) smallest = r;
        if (smallest === i) break;
        this.swap(i, smallest);
        i = smallest;
      }
    }
    return topId;
  }

  private swap(i: number, j: number): void {
    const ti = this.ids[i];
    this.ids[i] = this.ids[j];
    this.ids[j] = ti;
    const tp = this.pri[i];
    this.pri[i] = this.pri[j];
    this.pri[j] = tp;
  }
}
