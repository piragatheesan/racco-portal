-- =========================================================================
-- RACCO Attendance Management Portal — Supabase Schema
-- Rotaract Club of Colombo Odyssey | District 3220
-- Run in: Supabase Dashboard > SQL Editor
-- =========================================================================

create extension if not exists pgcrypto;

-- ── Enums ─────────────────────────────────────────────────────────────────
do $$ begin create type user_role      as enum ('admin','president','secretary'); exception when duplicate_object then null; end $$;
do $$ begin create type member_status  as enum ('Active','Inactive','Alumni');    exception when duplicate_object then null; end $$;
do $$ begin create type meeting_type   as enum ('BOD','General');                 exception when duplicate_object then null; end $$;
do $$ begin create type meeting_status as enum ('Scheduled','Completed','Cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type att_status     as enum ('Present','Late','Absent','Excused'); exception when duplicate_object then null; end $$;

-- ── Members ───────────────────────────────────────────────────────────────
create table if not exists public.members (
  id          uuid primary key default gen_random_uuid(),
  member_code text unique not null,       -- RACCO-001
  colody_id   text,                        -- COLODY-1001
  rmis_id     text,                        -- RMIS-2241
  ri_id       text,                        -- RI-9988
  full_name   text not null,
  dob         date,
  address     text,
  phone       text,
  email       text,
  designation text,                        -- role within club e.g. Director of IT
  status      member_status not null default 'Active',
  date_joined date not null default current_date,
  photo_url   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── Profiles (Supabase Auth users → portal roles) ────────────────────────
create table if not exists public.profiles (
  id        uuid primary key references auth.users(id) on delete cascade,
  username  text unique not null,
  full_name text not null,
  role      user_role not null default 'secretary',
  member_id uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ── Meetings ──────────────────────────────────────────────────────────────
create table if not exists public.meetings (
  id           uuid primary key default gen_random_uuid(),
  type         meeting_type not null,
  name         text not null,
  venue        text,
  meeting_date date not null,
  status       meeting_status not null default 'Scheduled',
  created_by   uuid references public.profiles(id),
  created_at   timestamptz not null default now()
);

create table if not exists public.meeting_attendance (
  id         uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  member_id  uuid not null references public.members(id) on delete cascade,
  status     att_status not null default 'Absent',
  marked_by  uuid references public.profiles(id),
  marked_at  timestamptz not null default now(),
  unique (meeting_id, member_id)
);

-- ── Meeting Minutes ───────────────────────────────────────────────────────
create table if not exists public.meeting_minutes (
  id           uuid primary key default gen_random_uuid(),
  meeting_id   uuid not null references public.meetings(id) on delete cascade,
  file_name    text not null,
  file_url     text not null,       -- Supabase Storage URL
  file_size_kb int,
  uploaded_by  uuid references public.profiles(id),
  uploaded_at  timestamptz not null default now()
);

-- ── Projects ──────────────────────────────────────────────────────────────
create table if not exists public.projects (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  project_date    date not null,
  committee       text,
  venue           text,
  chairperson_id  uuid references public.members(id) on delete set null,
  secretary_id    uuid references public.members(id) on delete set null,
  treasurer_id    uuid references public.members(id) on delete set null,  -- optional
  created_by      uuid references public.profiles(id),
  created_at      timestamptz not null default now()
);

-- All members auto-enrolled; no manual project_members table needed.
-- Attendance is tracked directly against all active members.

create table if not exists public.project_attendance (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  member_id  uuid not null references public.members(id) on delete cascade,
  status     att_status not null default 'Absent',
  marked_by  uuid references public.profiles(id),
  marked_at  timestamptz not null default now(),
  unique (project_id, member_id)
);

-- ── Project Minutes ───────────────────────────────────────────────────────
create table if not exists public.project_minutes (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  file_name   text not null,
  file_url    text not null,
  file_size_kb int,
  uploaded_by uuid references public.profiles(id),
  uploaded_at timestamptz not null default now()
);

-- ── Indexes ───────────────────────────────────────────────────────────────
create index if not exists idx_matt_member   on public.meeting_attendance(member_id);
create index if not exists idx_matt_meeting  on public.meeting_attendance(meeting_id);
create index if not exists idx_patt_member   on public.project_attendance(member_id);
create index if not exists idx_patt_project  on public.project_attendance(project_id);
create index if not exists idx_meetings_date on public.meetings(meeting_date);
create index if not exists idx_projects_date on public.projects(project_date);

-- ── updated_at trigger ────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists trg_members_updated_at on public.members;
create trigger trg_members_updated_at
  before update on public.members
  for each row execute function public.set_updated_at();

-- ── Auto-create profile on new Auth user ─────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, username, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'secretary')
  );
  return new;
end; $$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── current role helper ───────────────────────────────────────────────────
create or replace function public.current_role_name()
returns user_role language sql security definer stable as $$
  select role from public.profiles where id = auth.uid();
$$;

-- ── Row Level Security ────────────────────────────────────────────────────
alter table public.members           enable row level security;
alter table public.profiles          enable row level security;
alter table public.meetings          enable row level security;
alter table public.meeting_attendance enable row level security;
alter table public.meeting_minutes   enable row level security;
alter table public.projects          enable row level security;
alter table public.project_attendance enable row level security;
alter table public.project_minutes   enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles for update to authenticated using (id = auth.uid());
drop policy if exists "profiles_admin" on public.profiles;
create policy "profiles_admin" on public.profiles for all to authenticated using (public.current_role_name()='admin') with check (public.current_role_name()='admin');

-- members
drop policy if exists "members_select" on public.members;
create policy "members_select" on public.members for select to authenticated using (true);
drop policy if exists "members_insert" on public.members;
create policy "members_insert" on public.members for insert to authenticated with check (public.current_role_name() in ('admin','secretary'));
drop policy if exists "members_update" on public.members;
create policy "members_update" on public.members for update to authenticated using (public.current_role_name() in ('admin','secretary'));
drop policy if exists "members_delete" on public.members;
create policy "members_delete" on public.members for delete to authenticated using (public.current_role_name()='admin');

-- meetings
drop policy if exists "meetings_select" on public.meetings;
create policy "meetings_select" on public.meetings for select to authenticated using (true);
drop policy if exists "meetings_insert" on public.meetings;
create policy "meetings_insert" on public.meetings for insert to authenticated with check (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "meetings_update" on public.meetings;
create policy "meetings_update" on public.meetings for update to authenticated using (public.current_role_name() in ('admin','secretary'));
drop policy if exists "meetings_delete" on public.meetings;
create policy "meetings_delete" on public.meetings for delete to authenticated using (public.current_role_name()='admin');

-- meeting_attendance
drop policy if exists "matt_select" on public.meeting_attendance;
create policy "matt_select" on public.meeting_attendance for select to authenticated using (true);
drop policy if exists "matt_insert" on public.meeting_attendance;
create policy "matt_insert" on public.meeting_attendance for insert to authenticated with check (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "matt_update" on public.meeting_attendance;
create policy "matt_update" on public.meeting_attendance for update to authenticated using (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "matt_delete" on public.meeting_attendance;
create policy "matt_delete" on public.meeting_attendance for delete to authenticated using (public.current_role_name()='admin');

-- meeting_minutes
drop policy if exists "mmin_select" on public.meeting_minutes;
create policy "mmin_select" on public.meeting_minutes for select to authenticated using (true);
drop policy if exists "mmin_insert" on public.meeting_minutes;
create policy "mmin_insert" on public.meeting_minutes for insert to authenticated with check (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "mmin_delete" on public.meeting_minutes;
create policy "mmin_delete" on public.meeting_minutes for delete to authenticated using (public.current_role_name()='admin');

-- projects
drop policy if exists "projects_select" on public.projects;
create policy "projects_select" on public.projects for select to authenticated using (true);
drop policy if exists "projects_insert" on public.projects;
create policy "projects_insert" on public.projects for insert to authenticated with check (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "projects_update" on public.projects;
create policy "projects_update" on public.projects for update to authenticated using (public.current_role_name() in ('admin','secretary'));
drop policy if exists "projects_delete" on public.projects;
create policy "projects_delete" on public.projects for delete to authenticated using (public.current_role_name()='admin');

-- project_attendance
drop policy if exists "patt_select" on public.project_attendance;
create policy "patt_select" on public.project_attendance for select to authenticated using (true);
drop policy if exists "patt_insert" on public.project_attendance;
create policy "patt_insert" on public.project_attendance for insert to authenticated with check (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "patt_update" on public.project_attendance;
create policy "patt_update" on public.project_attendance for update to authenticated using (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "patt_delete" on public.project_attendance;
create policy "patt_delete" on public.project_attendance for delete to authenticated using (public.current_role_name()='admin');

-- project_minutes
drop policy if exists "pmin_select" on public.project_minutes;
create policy "pmin_select" on public.project_minutes for select to authenticated using (true);
drop policy if exists "pmin_insert" on public.project_minutes;
create policy "pmin_insert" on public.project_minutes for insert to authenticated with check (public.current_role_name() in ('admin','president','secretary'));
drop policy if exists "pmin_delete" on public.project_minutes;
create policy "pmin_delete" on public.project_minutes for delete to authenticated using (public.current_role_name()='admin');

-- ── Dashboard summary view ────────────────────────────────────────────────
create or replace view public.v_member_attendance_summary as
select
  m.id as member_id,
  m.full_name,
  count(distinct ma.id) filter (where ma.status in ('Present','Late')) as meetings_attended,
  count(distinct ma.id) as meetings_total,
  count(distinct pa.id) filter (where pa.status in ('Present','Late')) as projects_attended,
  count(distinct pa.id) as projects_total
from public.members m
left join public.meeting_attendance ma on ma.member_id = m.id
left join public.project_attendance pa on pa.member_id = m.id
group by m.id, m.full_name;
