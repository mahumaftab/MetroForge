# MetroForge — A City-Scale Digital Twin Platform

An interactive, web-based digital twin for urban planning. MetroForge builds a
live 3D city from real OpenStreetMap data and lets planners test decisions —
traffic, pedestrians, evacuation, flooding, sunlight — in a virtual environment
before committing to them in the real world.

> Course project (Software Quality Engineering, DHA Suffa University) by
> Mariam Fatima, Mahum Aftab, Umama Saif & Abdul Rafay.

## Project structure

Each member has their own top-level folder. They are developed independently and
merged later. Rafay's working app is runnable today; the other three start empty.

```
MetroForge/
  Rafay/     Working app — 3D city + sun/shadow (the core).   runnable
  Umama/     Backend: login, sign-up & user roles.            empty (from scratch)
  Mahum/     Backend: database & public APIs.                 empty (from scratch)
  Mariam/    Frontend: easy UI (help, info, polish).          empty (from scratch)
```

See **[TEAM-TASKS.md](./TEAM-TASKS.md)** (simple) and **[MODULES.md](./MODULES.md)**
(detailed) for who does what.

## Features

> **Current 50% build:** the live 3D city and sun & shadow are working. The
> simulations, flood, scenarios, timeline and validation come in the next phase.

- 🗺️ **Live 3D city** from OpenStreetMap — buildings extruded by real height/
  level data, roads, water and green space, with orbit/pan/zoom and click-to-
  inspect. (§4.2, §4.3)
- ☀️ **Sun & shadow analysis** — real solar position for any date & time, with
  live shadows and a day/dusk/night sky. (§4.7)
- 🌊 **Flood & drainage** — real DEM elevation with a water-level model that
  reveals low-lying, flood-prone areas. (§4.6)
- 🚶 **Pedestrian simulation** — agents walk the real footpath network; crowd-
  density heatmap. (§4.4)
- 🚗 **Traffic simulation** — vehicles route the real road network; average-
  congestion overlay. (§4.5)
- 🚨 **Evacuation simulation** — nearest-exit routing, bottleneck detection and
  clearance-time estimates. (§4.8)
- 🧩 **Scenario management** — close roads, remove buildings, save/load
  scenarios, and compare traffic before vs after. (§4.9)
- ⏱️ **Timeline playback** — play, pause and scrub every simulation. (§4.10)
- 📊 **Validation** — compare simulated output against real measurements with
  MAE / RMSE / accuracy scoring. (§4.11)

## Tech stack

- **React + TypeScript + Vite**
- **Three.js** via **react-three-fiber** + **drei** (3D)
- **Zustand** (state)
- **OpenStreetMap / Overpass** (map data), **Nominatim** (geocoding),
  **Open-Meteo / Copernicus DEM** (elevation)

## Getting started

```bash
cd Rafay
npm install
npm run dev        # http://localhost:5173
```

Other scripts (run inside `Rafay/`): `npm run build` (type-check + production
build), `npm run preview`, `npm run typecheck`.

## Data & attribution

Map data © OpenStreetMap contributors, licensed under the
[ODbL](https://www.openstreetmap.org/copyright). Elevation from Open-Meteo
(Copernicus DEM). Building heights are estimated where OSM has no height data,
and all simulation outputs are clearly marked as model estimates.

## Status

- **Rafay/ — 50% milestone build:** live 3D city (OpenStreetMap) + sun & shadow,
  running. Simulations, flood, scenarios, timeline and validation are the next
  phase.
- **Umama/**, **Mahum/** and **Mariam/** — empty starting folders; each member
  builds their part (auth, database + API, UI) in their own folder.
