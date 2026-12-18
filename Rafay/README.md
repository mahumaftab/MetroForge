# Rafay — Core Platform & 3D Engine

This folder is the **MetroForge app** — a live 3D city built from real
OpenStreetMap data. It is the core that the rest of the project builds on.

## Built now (50% milestone)

| SRS | Module | What it does |
|---|---|---|
| §4.2 | Spatial data | Imports real OpenStreetMap data and projects it to local metres |
| §4.3 | 3D visualization | Buildings, roads, water & parks; orbit / pan / zoom; click-to-inspect; layer toggles |
| §4.7 | Sun & shadow | Real solar position for any date & time drives live shadows and sky |

## Next phase (final 100%)

Planned for the final build, on top of this foundation:

- §4.4 / §4.5 / §4.8 — Pedestrian, Traffic & Evacuation simulations
- §4.6 — Flood & drainage
- §4.9 — Scenarios (close roads / remove buildings) + before/after compare
- §4.10 — Timeline playback
- §4.11 — Validation (simulated vs real data, MAE / RMSE)

## Tech stack

- **React + TypeScript + Vite**
- **Three.js** via **react-three-fiber** + **drei** (3D)
- **Zustand** (state)
- Data: **Overpass** (OpenStreetMap), **Nominatim** (search), **Open-Meteo /
  Copernicus DEM** (elevation)

## How it works (data flow)

1. Pick or search an area → `lib/overpass.ts` fetches OSM data.
2. `lib/buildCity.ts` + `lib/geo.ts` parse it and project lat/lon to local metres.
3. `scene/*` turns it into merged 3D geometry and renders the city.
4. `scene/SunLight.tsx` places a shadow-casting light from the real solar position.
5. State flows one way through `store/useStore.ts` (Zustand): UI → store → scene.

## Folder map

```
src/
  config/   presets.ts (areas) · modules.ts (module list)
  lib/      geo · sun · overpass · buildCity        (data + maths)
  scene/    *.tsx — Three.js / react-three-fiber    (3D viewport)
  ui/       *.tsx — panels & overlays               (controls)
  store/    useStore.ts — Zustand                   (state)
```

## How to run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```
