# MetroForge — Who Does What (simple)

Short version to share with the team. Each member has their own folder and builds
their part independently; we merge them later.

| Member | Folder | Role | Their job (simple) |
|---|---|---|---|
| **Rafay** | `Rafay/` | 🧩 Lead + 3D | 3D city + sun/shadow now (50%); simulations, flood, scenarios, timeline, validation next; joins everything |
| **Umama** | `Umama/` | 🗄️ Backend | Login, sign-up & user roles |
| **Mahum** | `Mahum/` | 🗄️ Backend | Database + public APIs |
| **Mariam** | `Mariam/` | 🎨 Frontend | Easy UI (help, info, polish) |

> Rafay's working app is in `Rafay/`. The other three folders start **empty** —
> Umama, Mahum and Mariam each build their own part from scratch, and we merge
> them into the app later. Rafay does *not* build their parts for them.

---

## 🗄️ Umama — Login, Sign-up & Roles  ·  SRS §4.1
Backend / auth only. No 3D. Build it inside `Umama/`.

- [ ] Sign-up, login & password recovery
- [ ] User roles: Planner, Engineer, Researcher, Admin, Public Viewer
- [ ] Role-based access (who can see / do what)
- [ ] User profile & account settings
- [ ] Admin page to manage users

**Stack:** Supabase Auth + profiles table

## 🗄️ Mahum — Database & Public APIs  ·  SRS §4.12
Backend / data only. No 3D. Build it inside `Mahum/`.

- [ ] Database tables: users, saved scenarios, simulation results
- [ ] Save & load scenarios / city data from the database
- [ ] REST API endpoints (submit a simulation, get results / data)
- [ ] API-key login for the API + JSON responses & errors
- [ ] Rate limiting + API documentation (Swagger)

**Stack:** Postgres / Supabase + FastAPI

## 🎨 Mariam — Easy Frontend (Help & Info)
Simple UI only. No backend, no 3D maths. Build it inside `Mariam/`.

- [ ] Help / About pop-up (what MetroForge is + what each tool does)
- [ ] Short "how to use" card on first open
- [ ] Light / dark theme toggle button
- [ ] Controls list (orbit · pan · zoom)
- [ ] Credits + map-data attribution (© OpenStreetMap)

**Stack:** React + CSS

## 🧩 Rafay — Lead + 3D core  (`Rafay/`)
The hard part, and keeps everything joined together.

**Done now (50% milestone):**
- 3D city from OpenStreetMap, click-to-inspect, layer toggles
- Sun & shadows (real solar position)

**Next phase (final 100%):**
- Pedestrian, traffic & evacuation simulations
- Flood (real elevation data)
- Scenarios (close roads / remove buildings), timeline, validation
- Wiring every module + the three teammates' parts together

---

### Running Rafay's app
```bash
cd Rafay
npm install
npm run dev     # http://localhost:5173
```

### Merging later
Each member builds inside their own folder. When a part is ready, we integrate it
into the app and connect it to the 3D core.
