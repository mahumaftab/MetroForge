# MetroForge — User Management API (Umama)

Modular **Python + FastAPI** backend for MetroForge User Management, Authentication, and Role-Based Access Control (**SRS §4.1**), backed by **Supabase** (`auth.users`, `profiles`, and `admin_audit_log`).

> **Important:** Run all commands from inside the `Umama` folder.

---

## Setup

### Windows (PowerShell)

1. Navigate into `Umama`:

   ```powershell
   cd Umama
   ```

2. Create and activate a virtual environment:

   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

   *(If PowerShell blocks script execution, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or use `venv\Scripts\activate.bat` in Command Prompt.)*

3. Install dependencies:

   ```powershell
   pip install -r requirements.txt
   ```

4. Create `.env` from `.env.example` and fill in your Supabase keys and CORS origins:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Start the development server:

   ```powershell
   uvicorn app.main:app --reload
   ```

### macOS / Linux

1. Navigate into `Umama`:

   ```bash
   cd Umama
   ```

2. Create and activate a virtual environment:

   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Create `.env` from `.env.example` and fill in your Supabase keys and CORS origins:

   ```bash
   cp .env.example .env
   ```

5. Start the development server:

   ```bash
   uvicorn app.main:app --reload
   ```

---

## Environment Variables (`.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `SUPABASE_URL` | Yes | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Yes | Supabase anon/public key (used for per-request user auth calls) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service-role key (server-side admin operations only; never exposed to clients or logged) |
| `CORS_ORIGINS` | Optional | Comma-separated list of allowed frontend origins (e.g. `http://localhost:5173`) |

---

## Database Setup & Creating the First Admin

1. Run [docs/supabase-setup.sql](docs/supabase-setup.sql) once in the **Supabase SQL Editor**. This creates `public.profiles`, `public.admin_audit_log`, `public.is_admin()`, the sign-up trigger, the non-admin privilege guard trigger, and Row-Level Security (RLS) policies.
2. Sign up a user account via `POST /auth/signup` (every new user defaults to `Public Viewer`).
3. Promote that account to the first `Admin` in the Supabase SQL Editor:

   ```sql
   update public.profiles set role = 'Admin' where email = 'EMAIL_HERE';
   ```

---

## API Endpoints

Once running (`uvicorn app.main:app --reload`), interactive Swagger docs are available at `http://127.0.0.1:8000/docs`.

| Method | Path | Description | Allowed Roles |
| --- | --- | --- | --- |
| `GET` | `/health` | Service liveness check (`{"status": "ok"}`) | Public (no auth) |
| `POST` | `/auth/signup` | Register a new account (always starts as `Public Viewer`) | Public (no auth) |
| `POST` | `/auth/login` | Sign in and return access/refresh tokens + profile | Public (no auth; active accounts only) |
| `POST` | `/auth/logout` | Invalidate the caller's Supabase session | Any active authenticated role (`Urban Planner`, `Engineer`, `Researcher`, `Admin`, `Public Viewer`) |
| `POST` | `/auth/refresh` | Exchange a refresh token for a new token pair | Public with valid refresh token (active accounts only) |
| `POST` | `/auth/forgot-password` | Request a password reset email (non-enumerating response) | Public (no auth) |
| `POST` | `/auth/reset-password` | Set a new password using the email recovery `access_token` | Public with valid recovery token |
| `GET` | `/users/me` | Get the current user's profile and role | Any active authenticated role |
| `PATCH` | `/users/me` | Update the current user's `full_name` only | Any active authenticated role |
| `POST` | `/users/me/change-password` | Verify current password and set a new password | Any active authenticated role |
| `GET` | `/users/me/permissions` | Return current `role` and granted permission names | Any active authenticated role |
| `GET` | `/admin/users` | List/search/filter users with pagination (`items`, `total`) | `Admin` only (`manageUsers`) |
| `GET` | `/admin/users/{user_id}` | Fetch a single user's profile by UUID | `Admin` only (`manageUsers`) |
| `PATCH` | `/admin/users/{user_id}/role` | Update a user's role (cannot change own role; writes audit log) | `Admin` only (`manageUsers`) |
| `PATCH` | `/admin/users/{user_id}/status` | Activate/deactivate user + ban/unban in Auth (cannot target self; writes audit log) | `Admin` only (`manageUsers`) |

---

## Integration with the main app

To merge this module into the main MetroForge FastAPI backend:

1. **Mount the routers in the main FastAPI app** using `app.include_router`:

   ```python
   from fastapi import FastAPI
   from app.routers import admin, auth, users

   app = FastAPI(title="MetroForge API")
   app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
   app.include_router(users.router, prefix="/users", tags=["Profile"])
   app.include_router(admin.router, prefix="/admin", tags=["Admin"])
   ```

2. **Send the Bearer token on every authenticated request**:
   Clients sign in through `POST /auth/login` and send the returned `access_token` in the `Authorization` header:

   ```http
   Authorization: Bearer <access_token>
   ```

3. **Fetch permissions on startup/login to gate UI modules**:
   The frontend should call `GET /users/me/permissions` with the Bearer token. It receives:

   ```json
   {
     "role": "Urban Planner",
     "permissions": [
       "viewPublicModels",
       "runSimulations",
       "createScenarios",
       "editScenarios"
     ]
   }
   ```

   Use the `permissions` list to show or hide UI modules/actions for the signed-in user.

4. **Protect the main app's own endpoints** by reusing `require_permission` and `require_role` from `app.dependencies`:

   ```python
   from fastapi import APIRouter, Depends
   from app.dependencies import require_permission, require_role
   from app.schemas import ProfileOut, Role

   scenarios_router = APIRouter()

   @scenarios_router.post("/scenarios")
   async def create_scenario(
       current_user: ProfileOut = Depends(require_permission("createScenarios")),
   ):
       return {"created_by": str(current_user.id)}

   @scenarios_router.get("/validation/audit")
   async def view_validation(
       current_user: ProfileOut = Depends(
           require_role(Role.RESEARCHER, Role.ENGINEER, Role.ADMIN)
       ),
   ):
       return {"viewer_role": current_user.role.value}
   ```

---

## Running Tests

From inside `Umama/` with the virtual environment active:

```bash
pytest -v
```
