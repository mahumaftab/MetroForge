import { create } from "zustand";
import type {
  CityModel,
  EditTool,
  LatLon,
  LayerState,
  LoadStatus,
  ModuleId,
  Selection,
} from "../types";
import { fetchCityData, geocode } from "../lib/overpass";
import { buildCity } from "../lib/buildCity";
import { estimateUtcOffsetMinutes } from "../lib/sun";
import { CONFIG, DEFAULT_PRESET } from "../config/presets";
import { clamp } from "../lib/geo";
import { RoadGraph } from "../sim/graph";
import {
  autoExits,
  buildEvacuationSim,
  buildPedestrianSim,
  buildTrafficSim,
  type SimKind,
  type Simulation,
} from "../sim/simulation";
import { fetchTerrainGrid, type TerrainGrid } from "../lib/terrain";

export interface SunClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  utcOffsetMinutes: number;
}

export interface SimMetrics {
  agents: number;
  avgRoute: number;
  peakLoad: number;
  congested: number;
}
export interface Comparison {
  baseline: SimMetrics;
  scenario: SimMetrics;
}

export interface SavedScenario {
  id: string;
  name: string;
  areaName: string;
  closedRoads: number[];
  removedBuildings: number[];
  createdAt: number;
}

const SCENARIO_KEY = "metroforge.scenarios";

function loadScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(SCENARIO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function persistScenarios(list: SavedScenario[]): void {
  try {
    localStorage.setItem(SCENARIO_KEY, JSON.stringify(list));
  } catch {

  }
}

function simMetrics(sim: Simulation): SimMetrics {
  const agents = sim.agents.length;
  const avgRoute = agents ? sim.agents.reduce((s, a) => s + a.total, 0) / agents : 0;
  let congested = 0;
  if (sim.edgeLoad) {
    for (let i = 0; i < sim.edgeLoad.length; i++) if (sim.edgeLoad[i] >= 1.5) congested++;
  }
  return { agents, avgRoute, peakLoad: sim.edgeLoadMax, congested };
}

interface AppState {

  status: LoadStatus;
  error: string | null;
  loadingMessage: string;
  city: CityModel | null;
  areaName: string;
  radius: number;
  layers: LayerState;
  selection: Selection | null;
  sun: SunClock;

  activeModule: ModuleId;

  graph: RoadGraph | null;
  sim: Simulation | null;
  simBuilding: boolean;
  simTime: number;
  playing: boolean;
  simSpeed: number;
  pedCount: number;
  carCount: number;
  evacCount: number;
  exitCount: number;

  editTool: EditTool;
  closedRoads: Set<number>;
  removedBuildings: Set<number>;
  scenarios: SavedScenario[];
  comparison: Comparison | null;
  comparing: boolean;

  terrain: TerrainGrid | null;
  terrainStatus: LoadStatus;
  terrainError: string | null;
  waterLevel: number;

  loadArea: (center: LatLon, radius: number, name: string) => Promise<void>;
  searchAndLoad: (query: string) => Promise<void>;
  reload: () => void;
  setRadius: (r: number) => void;
  toggleLayer: (key: keyof LayerState) => void;
  setSelection: (s: Selection | null) => void;
  setSunHour: (hour: number) => void;
  setSunDate: (year: number, month: number, day: number) => void;

  setModule: (m: ModuleId) => void;

  ensureGraph: () => RoadGraph | null;
  runSim: (kind: SimKind) => void;
  clearSim: () => void;
  togglePlay: () => void;
  setPlaying: (p: boolean) => void;
  setSimTime: (t: number) => void;
  setSimSpeed: (s: number) => void;
  advanceSim: (dt: number) => void;
  setSimCount: (kind: SimKind, n: number) => void;
  setExitCount: (n: number) => void;

  setEditTool: (t: EditTool) => void;
  toggleRoadClosure: (roadId: number) => void;
  toggleBuildingRemoval: (id: number) => void;
  clearScenario: () => void;
  saveScenario: (name: string) => void;
  loadScenarioById: (id: string) => void;
  deleteScenario: (id: string) => void;
  runComparison: () => void;

  fetchTerrain: () => Promise<void>;
  setWaterLevel: (n: number) => void;
}

let activeController: AbortController | null = null;
const now = new Date();

export const useStore = create<AppState>((set, get) => ({
  status: "idle",
  error: null,
  loadingMessage: "",
  city: null,
  areaName: DEFAULT_PRESET.name,
  radius: DEFAULT_PRESET.radius,
  layers: {
    buildings: true,
    roads: true,
    water: true,
    green: true,
    shadows: true,
    sunExposure: false,
  },
  selection: null,
  sun: {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: 13,
    utcOffsetMinutes: estimateUtcOffsetMinutes(DEFAULT_PRESET.center.lon),
  },

  activeModule: "explore",

  graph: null,
  sim: null,
  simBuilding: false,
  simTime: 0,
  playing: false,
  simSpeed: 4,
  pedCount: 220,
  carCount: 180,
  evacCount: 400,
  exitCount: 4,

  editTool: "none",
  closedRoads: new Set(),
  removedBuildings: new Set(),
  scenarios: loadScenarios(),
  comparison: null,
  comparing: false,

  terrain: null,
  terrainStatus: "idle",
  terrainError: null,
  waterLevel: 2,

  loadArea: async (center, radius, name) => {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;

    set({
      status: "loading",
      error: null,
      loadingMessage: "Querying OpenStreetMap…",
      selection: null,
      radius,
    });

    try {
      const { elements, bbox } = await fetchCityData(center, radius, controller.signal);
      if (controller.signal.aborted) return;
      set({ loadingMessage: "Building 3D city model…" });

      const city = buildCity(elements, center, bbox, radius);
      if (controller.signal.aborted) return;

      set({
        city,
        areaName: name,
        status: "ready",
        loadingMessage: "",
        sun: { ...get().sun, utcOffsetMinutes: estimateUtcOffsetMinutes(center.lon) },

        graph: null,
        sim: null,
        simTime: 0,
        playing: false,
        closedRoads: new Set(),
        removedBuildings: new Set(),
        comparison: null,
        terrain: null,
        terrainStatus: "idle",
        terrainError: null,
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      set({
        status: "error",
        loadingMessage: "",
        error: err instanceof Error ? err.message : "Failed to load area.",
      });
    }
  },

  searchAndLoad: async (query) => {
    const q = query.trim();
    if (!q) return;
    set({ status: "loading", error: null, loadingMessage: `Finding “${q}”…`, selection: null });
    try {
      const result = await geocode(q);
      if (!result) {
        set({ status: "error", error: `No location found for “${q}”.`, loadingMessage: "" });
        return;
      }
      await get().loadArea(result.center, get().radius, result.name.split(",").slice(0, 2).join(","));
    } catch (err) {
      set({
        status: "error",
        loadingMessage: "",
        error: err instanceof Error ? err.message : "Search failed.",
      });
    }
  },

  reload: () => {
    const { city } = get();
    if (city) get().loadArea(city.center, get().radius, get().areaName);
    else get().loadArea(DEFAULT_PRESET.center, DEFAULT_PRESET.radius, DEFAULT_PRESET.name);
  },

  setRadius: (r) => set({ radius: clamp(Math.round(r), CONFIG.minRadius, CONFIG.maxRadius) }),
  toggleLayer: (key) => set((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } })),
  setSelection: (selection) => set({ selection }),
  setSunHour: (hour) => set((s) => ({ sun: { ...s.sun, hour: clamp(hour, 0, 24) } })),
  setSunDate: (year, month, day) => set((s) => ({ sun: { ...s.sun, year, month, day } })),

  setModule: (m) =>
    set((s) => ({
      activeModule: m,

      editTool: m === "scenario" ? s.editTool : "none",
      selection: null,
    })),

  ensureGraph: () => {
    let g = get().graph;
    if (!g) {
      const city = get().city;
      if (!city) return null;
      g = RoadGraph.build(city.roads);
      set({ graph: g });
    }
    return g;
  },

  runSim: (kind) => {
    const city = get().city;
    if (!city) return;
    set({ simBuilding: true });
    setTimeout(() => {
      const g = get().ensureGraph();
      if (!g) {
        set({ simBuilding: false });
        return;
      }
      g.applyClosedRoads(get().closedRoads);
      let sim: Simulation;
      if (kind === "pedestrian") sim = buildPedestrianSim(g, get().pedCount, city.radius);
      else if (kind === "traffic") sim = buildTrafficSim(g, get().carCount, city.radius);
      else {
        const exits = autoExits(g, city.radius, get().exitCount);
        sim = buildEvacuationSim(g, get().evacCount, exits, city.radius);
      }
      set({ sim, simTime: 0, playing: true, simBuilding: false });
    }, 15);
  },

  clearSim: () => set({ sim: null, playing: false, simTime: 0 }),

  togglePlay: () => set((s) => ({ playing: !s.playing })),
  setPlaying: (playing) => set({ playing }),
  setSimTime: (t) => {
    const sim = get().sim;
    const dur = sim ? sim.duration : 0;
    set({ simTime: clamp(t, 0, dur), playing: false });
  },
  setSimSpeed: (simSpeed) => set({ simSpeed: clamp(simSpeed, 0.5, 20) }),

  advanceSim: (dt) => {
    const { sim, playing, simSpeed, simTime } = get();
    if (!sim || !playing) return;
    let t = simTime + dt * simSpeed;
    if (sim.loop) {
      if (t >= sim.duration) t %= sim.duration;
    } else if (t >= sim.duration) {
      set({ simTime: sim.duration, playing: false });
      return;
    }
    set({ simTime: t });
  },

  setSimCount: (kind, n) => {
    if (kind === "pedestrian") set({ pedCount: clamp(Math.round(n), 20, 600) });
    else if (kind === "traffic") set({ carCount: clamp(Math.round(n), 20, 500) });
    else set({ evacCount: clamp(Math.round(n), 50, 1000) });
  },
  setExitCount: (n) => set({ exitCount: clamp(Math.round(n), 1, 8) }),

  setEditTool: (t) => set((s) => ({ editTool: s.editTool === t ? "none" : t, selection: null })),

  toggleRoadClosure: (roadId) => {
    const s = new Set(get().closedRoads);
    s.has(roadId) ? s.delete(roadId) : s.add(roadId);
    const g = get().graph;
    if (g) g.applyClosedRoads(s);
    set({ closedRoads: s, comparison: null });
  },

  toggleBuildingRemoval: (id) => {
    const s = new Set(get().removedBuildings);
    s.has(id) ? s.delete(id) : s.add(id);
    set({ removedBuildings: s });
  },

  clearScenario: () => {
    const g = get().graph;
    if (g) g.applyClosedRoads(new Set());
    set({ closedRoads: new Set(), removedBuildings: new Set(), comparison: null });
  },

  saveScenario: (name) => {
    const entry: SavedScenario = {
      id: `${Date.now()}`,
      name: name.trim() || "Untitled scenario",
      areaName: get().areaName,
      closedRoads: [...get().closedRoads],
      removedBuildings: [...get().removedBuildings],
      createdAt: Date.now(),
    };
    const list = [entry, ...get().scenarios];
    persistScenarios(list);
    set({ scenarios: list });
  },

  loadScenarioById: (id) => {
    const found = get().scenarios.find((s) => s.id === id);
    if (!found) return;
    const closed = new Set(found.closedRoads);
    const g = get().graph;
    if (g) g.applyClosedRoads(closed);
    set({
      closedRoads: closed,
      removedBuildings: new Set(found.removedBuildings),
      comparison: null,
    });
  },

  deleteScenario: (id) => {
    const list = get().scenarios.filter((s) => s.id !== id);
    persistScenarios(list);
    set({ scenarios: list });
  },

  runComparison: () => {
    const city = get().city;
    const g = get().ensureGraph();
    if (!city || !g) return;
    set({ comparing: true });
    setTimeout(() => {
      g.applyClosedRoads(new Set());
      const base = buildTrafficSim(g, get().carCount, city.radius, 101);
      g.applyClosedRoads(get().closedRoads);
      const scen = buildTrafficSim(g, get().carCount, city.radius, 101);
      set({
        comparison: { baseline: simMetrics(base), scenario: simMetrics(scen) },
        comparing: false,
      });
    }, 15);
  },

  fetchTerrain: async () => {
    const city = get().city;
    if (!city) return;
    set({ terrainStatus: "loading", terrainError: null });
    try {
      const terrain = await fetchTerrainGrid(city.center, city.radius);

      if (get().city?.center !== city.center) return;
      set({ terrain, terrainStatus: "ready" });
    } catch (err) {
      set({
        terrainStatus: "error",
        terrainError: err instanceof Error ? err.message : "Failed to load terrain.",
      });
    }
  },

  setWaterLevel: (n) => set({ waterLevel: clamp(n, 0, 25) }),
}));
