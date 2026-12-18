import { create } from "zustand";
import type {
  CityModel,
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

export interface SunClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  utcOffsetMinutes: number;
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

  loadArea: (center: LatLon, radius: number, name: string) => Promise<void>;
  searchAndLoad: (query: string) => Promise<void>;
  reload: () => void;
  setRadius: (r: number) => void;
  toggleLayer: (key: keyof LayerState) => void;
  setSelection: (s: Selection | null) => void;
  setSunHour: (hour: number) => void;
  setSunDate: (year: number, month: number, day: number) => void;
  setModule: (m: ModuleId) => void;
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
    labels: true,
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
      const searchRadius = Math.max(get().radius, 2000);
      await get().loadArea(result.center, searchRadius, result.name.split(",").slice(0, 2).join(","));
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
  setModule: (m) => set({ activeModule: m, selection: null }),
}));
