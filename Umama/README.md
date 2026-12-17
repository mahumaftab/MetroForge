# Umama — User Management (Login, Sign-up & Roles)

Backend / authentication for MetroForge — **SRS §4.1**. This is server + auth
work only; there is no 3D here. Build it **from scratch in this folder**. It will
be merged into the main app (`../Rafay`) later.

## What to build

- Sign-up, login, logout and password recovery
- User **roles**: Urban Planner, Engineer, Researcher, Admin, Public Viewer
- **Role-based access control** (who can see / do what)
- User profile + account settings
- An **admin** screen to view, update and deactivate users

## Recommended stack

**Supabase Auth** (easiest) + a `profiles` table + Row-Level Security (RLS).
*Alternative:* your own Node/Express or FastAPI server with JWT tokens.

## How to do it — step by step

1. **Create a Supabase project** (free tier). Note the Project URL and anon key.
2. **Install the client** in your front-end: `npm i @supabase/supabase-js` and
   create one `supabase` client with those keys.
3. **Auth calls:** use `supabase.auth.signUp()`, `signInWithPassword()`,
   `signOut()` and `resetPasswordForEmail()`.
4. **Profiles table:** create `profiles (id uuid references auth.users, full_name
   text, role text default 'Public Viewer')`. Insert a row when a user signs up.
5. **Roles + RLS:** store the role in `profiles`. Add RLS policies so users can
   read/update only their own row, and only Admins can change others.
6. **Screens to build:** Login, Sign-up, Forgot Password, Profile, and an Admin
   user-list (change role / deactivate).
7. **Expose the session** (current user + role) so the app can show or hide
   features per role.

## Suggested structure

```
Umama/
  src/
    supabaseClient.ts     # the configured client
    auth/                 # login, signup, recovery screens + hooks
    profile/              # profile + account settings
    admin/                # user management screen
  README.md
```

## How it connects to the app

The main app will wrap its UI so a user must log in first, and will read the
current user's **role** to decide which modules/tools are available.

## How to test

- Sign up a new user → confirm a `profiles` row is created.
- Log in / log out / reset password.
- Log in as each role and confirm the right access.
- As Admin, change another user's role and deactivate an account.
