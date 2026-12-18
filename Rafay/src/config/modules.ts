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
];

export const MODULE_MAP: Record<ModuleId, ModuleMeta> = Object.fromEntries(
  MODULES.map((m) => [m.id, m]),
) as Record<ModuleId, ModuleMeta>;
