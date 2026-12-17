# MetroForge — Module Work Breakdown

How the SRS functional modules (§4) are split across the four members. Each member
has their own top-level folder; parts are built independently and merged later.
Rafay's working app lives in `Rafay/`; the other three folders are empty starting
points.

| Member | Folder | Area | Does | Status |
|---|---|---|---|---|
| **Abdul Rafay** | `Rafay/` | 🧩 Lead + 3D / simulation core (the hard part) | §4.2 Spatial · §4.3 3D · §4.6 Flood · §4.7 Sun · §4.4 Pedestrian · §4.5 Traffic · §4.8 Evacuation · §4.9 Scenario · §4.10 Timeline · §4.11 Validation | ✅ Built |
| **Umama Saif** | `Umama/` | 🗄️ Backend — login & roles | §4.1 User Management | ⬜ From scratch |
| **Mahum Aftab** | `Mahum/` | 🗄️ Backend — database & API | §4.12 Public API + database | ⬜ From scratch |
| **Mariam Fatima** | `Mariam/` | 🎨 Frontend — easy UI | Help & Info / UI polish | ⬜ From scratch |

Rafay (team lead) does **not** build the other three members' parts — each owns
and builds their own, from scratch, in their own folder, to be merged in later.

Non-functional requirements (§5 — security, performance, usability, data
integrity) are cross-cutting and followed by everyone.

---

## ✅ Abdul Rafay — Lead + 3D / simulation core (`Rafay/`, built)

The foundation every other part renders into — and all the heavy simulation.

- **§4.2 Spatial Data** — live OpenStreetMap import via Overpass, geocoding,
  projection to local meters, feature classification & height estimation.
- **§4.3 3D Visualization** — buildings extruded from real footprints/heights,
  roads, water & parks; orbit/pan/zoom; click-to-inspect; layer toggles.
- **§4.7 Sun & Shadow** — real solar position drives a shadow-casting light.
- **§4.6 Flood & Drainage** — real DEM elevation, water-level model for low-lying,
  flood-prone areas.
- **§4.4 / §4.5 / §4.8 Mobility** — pedestrian, traffic & evacuation agent
  simulations (shared routing engine, Dijkstra + multi-source Dijkstra).
- **§4.9 / §4.10 / §4.11 Analysis** — scenarios (close roads / remove buildings),
  the playback timeline, and validation (simulated vs observed, MAE/RMSE).

## 🗄️ Umama Saif — Backend: login & roles (`Umama/`, from scratch)

Backend / auth, decoupled from the 3D app.

### §4.1 User Management — *Supabase Auth + profiles + RLS*
- Email/password sign-up, login & password recovery
- Roles: Planner, Engineer, Researcher, Admin, Public Viewer
- Role-based access control across modules
- User profiles & account settings
- Admin screen to update / deactivate users

## 🗄️ Mahum Aftab — Backend: database & public API (`Mahum/`, from scratch)

Backend / data, decoupled from the 3D app.

### §4.12 Public API + database — *Postgres / Supabase + FastAPI*
- Database tables: users, saved scenarios, simulation results
- Store & fetch saved scenarios and city data
- REST endpoints to submit simulations & read results
- API-key authentication, request validation & JSON errors
- Rate limiting, usage monitoring & published API docs (Swagger)

## 🎨 Mariam Fatima — Frontend: easy UI (`Mariam/`, from scratch)

Simple front-end only — no 3D maths, no backend.

- Help / About pop-up explaining MetroForge & each tool
- A short "how to use" card on first load
- Light / dark theme toggle button
- Controls list (orbit · pan · zoom)
- Credits + map-data attribution (© OpenStreetMap)

**Merging later:** the three folders are empty today. Each member develops their
part in their own folder, and it is integrated into the app in a later step.

---

## Architecture of the app (inside `Rafay/`)

```
Rafay/src/
  config/   presets.ts (areas)       modules.ts (module registry)
  lib/      geo · sun · overpass · buildCity · terrain      (data + math)
  sim/      graph · simulation · flood                      (engines)
  scene/    *.tsx — Three.js / react-three-fiber            (3D viewport)
  ui/       *.tsx — dashboard panels & overlays             (controls)
  store/    useStore.ts — Zustand (single source of truth)
```

State flows one way: **UI panels → store actions → engines → store →
scene/overlays**. A new module adds (1) an entry in `config/modules.ts`, (2) a
panel in `ui/`, and (3) optionally a scene component reading from the store.

## Run

```bash
cd Rafay
npm install
npm run dev     # http://localhost:5173
```
