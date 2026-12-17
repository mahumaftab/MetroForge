# Mahum — Database & Public API

Backend / data for MetroForge — **SRS §4.12** plus the shared **database**. There
is no 3D here. Build it **from scratch in this folder**. It will be merged into
the main app (`../Rafay`) later.

## What to build

- A **database** with tables for users, saved scenarios and simulation results
- Save & load scenarios / city data
- A **public REST API** so external apps can submit simulations and fetch data
- **API-key authentication** + request validation + clean JSON errors
- **Rate limiting** + automatic **API documentation** (Swagger)

## Recommended stack

**Postgres** (via Supabase, same DB as Umama's auth) for storage + **FastAPI**
(Python) for the API. FastAPI auto-generates Swagger docs at `/docs`.

## How to do it — step by step

1. **Design the schema.** Example tables:
   - `scenarios (id, name, owner_id, data jsonb, created_at)`
   - `simulation_results (id, scenario_id, kind, metrics jsonb, created_at)`
   - `api_keys (key, owner_id, active)`
2. **Create the tables** in Postgres/Supabase (SQL editor).
3. **Set up FastAPI:** `pip install fastapi uvicorn[standard] psycopg2-binary`
   and run with `uvicorn app.main:app --reload`.
4. **Define Pydantic models** for each request and response shape.
5. **Build the endpoints**, for example:
   - `POST /simulations` — submit a simulation request
   - `GET  /simulations/{id}` — fetch results
   - `GET  /scenarios` · `POST /scenarios` — list / save scenarios
   - `GET  /cities/{name}` — cached city data
6. **API-key auth:** require an `X-API-Key` header and validate it against the
   `api_keys` table (FastAPI dependency).
7. **Validation + errors:** reject bad input with `HTTPException` and return JSON
   error messages (4xx/5xx).
8. **Rate limiting:** add e.g. `slowapi` to cap requests per key.
9. **Docs:** FastAPI already serves `/docs` (Swagger) and `/redoc` — just add
   good titles and descriptions.
10. **CORS:** allow the app's origin so the front-end can call the API.

## Suggested structure

```
Mahum/
  app/
    main.py          # FastAPI app + CORS + routers
    db.py            # database connection
    models.py        # Pydantic request/response models
    auth.py          # API-key dependency
    routers/         # scenarios.py, simulations.py, cities.py
  schema.sql         # table definitions
  requirements.txt
  README.md
```

## How it connects to the app

The app currently saves scenarios to the browser's localStorage. Your API
replaces that, so scenarios and simulation results are stored on the server and
can be shared between users.

## How to test

Open `/docs` and try each endpoint, or use `curl` / Postman with a valid
`X-API-Key` header.
