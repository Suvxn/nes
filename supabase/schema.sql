-- ============================================================
-- NES 2027 (NIT Rourkela) — Supabase Database Schema
-- Run this in Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Enable pgcrypto for gen_random_uuid() (usually already enabled)
create extension if not exists pgcrypto;

-- 2. Users table (synced on Google OAuth login)
create table if not exists public.users (
  id uuid primary key,
  name text not null,
  email text not null unique,
  avatar_url text,
  phone text,
  role text not null default 'user'
    check (role in ('user', 'registration-team', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_email on public.users (email);
create index if not exists idx_users_role on public.users (role);

-- 3. Registrations table (one active registration per user; rejected can edit & resubmit)
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,

  -- Step I: User Details
  full_name text not null,
  email text not null,
  phone text not null,
  college_name text not null,
  enrollment_no text not null,
  branch text,
  year_of_study text,
  city_state text,

  -- ID Card (uploaded to ImageKit; only the URL & file ID are stored)
  id_card_imagekit_url text not null,
  id_card_imagekit_file_id text,

  -- Step II: Fee & QR
  registration_fee integer not null default 499,
  fee_paid_confirmed boolean not null default false,

  -- Step III: Payment Details (uploaded to ImageKit; only the URL & file ID are stored)
  payment_proof_imagekit_url text not null,
  payment_proof_imagekit_file_id text,
  utr_id text not null,
  transaction_id text not null,
  payment_app text,
  payment_date text,

  -- Review Workflow
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  review_note text,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  resubmission_count integer not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_registrations_status on public.registrations (status);
create index if not exists idx_registrations_utr on public.registrations (utr_id);
create index if not exists idx_registrations_txn on public.registrations (transaction_id);

-- 4. Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists trg_registrations_updated_at on public.registrations;
create trigger trg_registrations_updated_at
  before update on public.registrations
  for each row execute function public.set_updated_at();

-- 5. Protect ADMIN role: admin can ONLY be granted/revoked directly from the database!
--    When running from the API (service_role), attempting to change role to/from 'admin'
--    is rejected unless the session explicitly sets: SET LOCAL app.allow_admin_role_change = 'true';
--    Supabase SQL Editor runs as `postgres` (not `service_role`), so direct SQL updates work seamlessly.
create or replace function public.protect_admin_role()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('service_role', 'authenticated', 'anon') then
    if tg_op = 'INSERT' and new.role = 'admin' then
      if coalesce(current_setting('app.allow_admin_role_change', true), '') <> 'true' then
        raise exception 'Admin role can only be assigned directly from the database.';
      end if;
    end if;

    if tg_op = 'UPDATE' and new.role is distinct from old.role then
      if (old.role = 'admin' or new.role = 'admin')
         and coalesce(current_setting('app.allow_admin_role_change', true), '') <> 'true' then
        raise exception 'Admin role can only be altered directly from the database.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_admin_role on public.users;
create trigger trg_protect_admin_role
  before insert or update of role on public.users
  for each row execute function public.protect_admin_role();

-- 5b. Protect finalized registration status:
--     Once a registration is 'accepted' or 'rejected', it can ONLY be altered
--     directly from the Supabase database (SQL Editor / Table Editor as postgres).
create or replace function public.protect_finalized_registration_status()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('service_role', 'authenticated', 'anon') then
    if old.status in ('accepted', 'rejected') then
      raise exception 'Once accepted or rejected, a registration can only be altered directly from the database.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_finalized_registration_status on public.registrations;
create trigger trg_protect_finalized_registration_status
  before update on public.registrations
  for each row execute function public.protect_finalized_registration_status();

-- 6. Enable Row Level Security (all app access goes through verified server API routes)
alter table public.users enable row level security;
alter table public.registrations enable row level security;

-- Lock down direct anon/authenticated access (service_role bypasses RLS automatically)
drop policy if exists "deny_all_users" on public.users;
create policy "deny_all_users" on public.users
  for all using (false) with check (false);

drop policy if exists "deny_all_registrations" on public.registrations;
create policy "deny_all_registrations" on public.registrations
  for all using (false) with check (false);

-- Explicit table & schema grants for service_role (required on newer Supabase projects)
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.users to service_role;
grant select, insert, update, delete on table public.registrations to service_role;
revoke all on table public.users from anon, authenticated;
revoke all on table public.registrations from anon, authenticated;

-- 7. Images are stored in ImageKit only (URLs saved in public.registrations).
--    No Supabase Storage bucket is required.

-- 8. In-App Analytics & Core Web Vitals (so admins can view analytics right inside /portal
--    even without access to the Vercel Dashboard)
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  event_type text not null, -- 'pageview' | custom funnel event name
  path text not null default '/',
  referrer text,
  device_type text not null default 'desktop', -- 'mobile' | 'tablet' | 'desktop'
  browser text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_created_at on public.analytics_events (created_at desc);
create index if not exists idx_analytics_events_type on public.analytics_events (event_type);
create index if not exists idx_analytics_events_session on public.analytics_events (session_id);

create table if not exists public.web_vitals (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  metric_name text not null, -- 'LCP' | 'INP' | 'CLS' | 'FCP' | 'TTFB'
  value double precision not null,
  rating text, -- 'good' | 'needs-improvement' | 'poor'
  path text not null default '/',
  device_type text not null default 'desktop',
  created_at timestamptz not null default now()
);

create index if not exists idx_web_vitals_created_at on public.web_vitals (created_at desc);
create index if not exists idx_web_vitals_metric on public.web_vitals (metric_name);

alter table public.analytics_events enable row level security;
alter table public.web_vitals enable row level security;

drop policy if exists "deny_all_analytics_events" on public.analytics_events;
create policy "deny_all_analytics_events" on public.analytics_events
  for all using (false) with check (false);

drop policy if exists "deny_all_web_vitals" on public.web_vitals;
create policy "deny_all_web_vitals" on public.web_vitals
  for all using (false) with check (false);

grant select, insert, delete on table public.analytics_events to service_role;
grant select, insert, delete on table public.web_vitals to service_role;
revoke all on table public.analytics_events from anon, authenticated;
revoke all on table public.web_vitals from anon, authenticated;

-- ============================================================
-- How to promote your first ADMIN from Supabase SQL Editor:
-- 1. First log in once on the website using Google.
-- 2. Run:
--    update public.users
--    set role = 'admin'
--    where email = 'your-email@gmail.com';
-- ============================================================
