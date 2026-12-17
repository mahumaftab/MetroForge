import type { ModuleId } from "../types";

export interface ModuleMeta {
  id: ModuleId;
  label: string;
  icon: string;
  srs: string;
}

export const MODULES: ModuleMeta[] = [
  { id: "explore", label: "Explore", icon: "🧭", srs: "§4.3" },
  { id: "sun", label: "Sun & Shadow", icon: "☀️", srs: "§4.7" },
  { id: "flood", label: "Flood", icon: "🌊", srs: "§4.6" },
  { id: "pedestrian", label: "Pedestrians", icon: "🚶", srs: "§4.4" },
  { id: "traffic", label: "Traffic", icon: "🚗", srs: "§4.5" },
  { id: "evacuation", label: "Evacuation", icon: "🚨", srs: "§4.8" },
  { id: "scenario", label: "Scenarios", icon: "🧩", srs: "§4.9 · §4.10" },
  { id: "validation", label: "Validation", icon: "📊", srs: "§4.11" },
];

export const MODULE_MAP: Record<ModuleId, ModuleMeta> = Object.fromEntries(
  MODULES.map((m) => [m.id, m]),
) as Record<ModuleId, ModuleMeta>;
