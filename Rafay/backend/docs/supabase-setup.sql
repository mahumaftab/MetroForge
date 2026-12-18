-- ============================================================================
-- MetroForge User Management Module (SRS section 4.1)
-- Single-run Supabase PostgreSQL setup script
-- Creates ONLY user management tables: public.profiles and public.admin_audit_log
-- ============================================================================

-- 1. Profiles table linked 1:1 with auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'Public Viewer'
    check (
      role in (
        'Urban Planner',
        'Engineer',
        'Researcher',
        'Admin',
        'Public Viewer'
      )
    ),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (email);
create index if not exists profiles_role_idx on public.profiles (role);

-- 2. Admin helper (SECURITY DEFINER avoids recursive RLS evaluation on profiles)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'Admin'
      and is_active = true
  );
$$;

-- 3. Sign-up trigger: create a Public Viewer profile row whenever a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), ''),
    coalesce(new.email, ''),
    'Public Viewer',
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 4. Guard trigger: prevent non-admins from changing role or is_active
create or replace function public.prevent_non_admin_privilege_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if new.role is distinct from old.role
     or new.is_active is distinct from old.is_active then
    -- Allow backend service_role client, direct DB owner/SQL Editor, or an active Admin.
    if jwt_role = 'service_role'
       or current_user in ('postgres', 'supabase_admin', 'service_role')
       or public.is_admin() then
      return new;
    end if;

    raise exception 'Only administrators can change role or is_active.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_non_admin_privilege_change on public.profiles;
create trigger trg_prevent_non_admin_privilege_change
  before update on public.profiles
  for each row
  execute function public.prevent_non_admin_privilege_change();

-- 5. Row-Level Security (RLS) policies on public.profiles
alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Admin audit log table (RLS enabled with NO public policies; service role only)
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete restrict,
  target_user_id uuid not null references public.profiles (id) on delete restrict,
  action text not null check (action in ('role_change', 'status_change')),
  old_value text not null,
  new_value text not null,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_target_idx
  on public.admin_audit_log (target_user_id, created_at desc);

alter table public.admin_audit_log enable row level security;
