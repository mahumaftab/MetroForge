# Rafay — Core Platform & 3D / Simulation Engine

This folder is the **working MetroForge app**. It builds a live 3D city from real
OpenStreetMap data and runs all the heavy simulations. It is the core that the
other three members' parts (auth, database/API, extra UI) plug into and are
merged with later.

## What this part covers (SRS modules)

| SRS | Module | What it does |
|---|---|---|
| §4.2 | Spatial Data | Imports real OpenStreetMap data, projects it to local metres |
| §4.3 | 3D Visualization | Extrudes buildings, draws roads/water/parks, orbit/pan/zoom, click-to-inspect |
| §4.7 | Sun & Shadow | Real solar position drives a shadow-casting light |
| §4.6 | Flood & Drainage | Real elevation (DEM) + water-level model for flood-prone areas |
| §4.4 | Pedestrian | Agents walk the footpath network; crowd-density heatmap |
| §4.5 | Traffic | Vehicles route the road network; congestion overlay |
| §4.8 | Evacuation | Nearest-exit routing, bottlenecks, clearance time |
| §4.9 | Scenarios | Close roads / remove buildings; save, load and compare |
| §4.10 | Timeline | Play / pause / scrub every simulation |
| §4.11 | Validation | Compare simulated vs real data (MAE / RMSE / accuracy) |

## Tech stack

- **React + TypeScript + Vite**
- **Three.js** via **react-three-fiber** + **drei** (3D rendering)
- **Zustand** (single state store)
- Data: **Overpass** (OpenStreetMap), **Nominatim** (search), **Open-Meteo /
  Copernicus DEM** (elevation)

## How it works (data flow)

1. The user picks or searches an area → `lib/overpass.ts` fetches OSM data.
2. `lib/buildCity.ts` + `lib/geo.ts` parse it and project lat/lon to local metres.
3. `scene/*` turns it into merged 3D geometry and renders the city.
4. Simulations build a road graph (`sim/graph.ts`), run Dijkstra / multi-source
   Dijkstra, and sample agent positions over time (`sim/simulation.ts`).
5. State flows **one way**: UI panel → store action → engine → store → 3D scene.
   Everything shares `store/useStore.ts`.

## Folder map

```
src/
  config/   presets.ts (areas) · modules.ts (module list)
  lib/      geo · sun · overpass · buildCity · terrain      (data + maths)
  sim/      graph · simulation · flood                      (engines)
  scene/    *.tsx — Three.js / react-three-fiber            (3D viewport)
  ui/       *.tsx — dashboard panels & overlays             (controls)
  store/    useStore.ts — Zustand                           (state)
```

## How to run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```

## How the others merge in later

- **Umama (auth)** — add a login screen and gate the app; show/hide features by
  user role.
- **Mahum (database + API)** — replace the current localStorage saving so
  scenarios and simulation results are stored on the server and shared.
- **Mariam (UI)** — drop in the Help/About pop-up, theme toggle and controls
  list as components in the toolbar/header.
