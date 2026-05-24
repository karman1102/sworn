-- ============================================================
-- Sworn — full DB setup
-- Run this in Supabase Dashboard → SQL Editor
-- Safe to re-run: all statements are idempotent
-- ============================================================

-- 1. TABLES
-- ============================================================

create table if not exists public.profiles (
  id            uuid primary key,
  display_name  text not null,
  avatar_color  text default 'green',
  created_at    timestamptz default now()
);

create table if not exists public.pods (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  goal          text,
  invite_token  text unique not null,
  created_by    uuid references public.profiles(id),
  created_at    timestamptz default now()
);

create table if not exists public.pod_members (
  pod_id     uuid references public.pods(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete cascade,
  joined_at  timestamptz default now(),
  primary key (pod_id, user_id)
);

create table if not exists public.checkins (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references public.profiles(id),
  pod_id          uuid references public.pods(id),
  steps           int,
  workout         boolean default false,
  weight_kg       numeric(5,2),
  sleep_hours     numeric(4,2),
  water_cups      int,
  supplements     boolean default false,
  off_plan        boolean default false,
  meal_photo_url  text,
  checked_in_at   timestamptz default now()
);

-- AT TIME ZONE is STABLE (not IMMUTABLE) in PG's type system, so a direct
-- functional index on timestamptz::date is rejected. This wrapper is safe to
-- declare IMMUTABLE because UTC's offset is fixed by definition.
create or replace function public.utc_date(ts timestamptz)
  returns date language sql immutable as $$
    select (ts at time zone 'UTC')::date
  $$;

create unique index if not exists checkins_user_pod_day_idx
  on public.checkins (user_id, pod_id, public.utc_date(checked_in_at));

-- 2. AUTO-CREATE PROFILE ON GOOGLE SIGNUP
-- ============================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'full_name',
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any existing auth.users that don't yet have a profile (safe to re-run).
insert into public.profiles (id, display_name)
select
  u.id,
  coalesce(
    u.raw_user_meta_data->>'name',
    u.raw_user_meta_data->>'full_name',
    split_part(u.email, '@', 1)
  )
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- 3. ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.pods        enable row level security;
alter table public.pod_members enable row level security;
alter table public.checkins    enable row level security;

-- profiles
drop policy if exists "Own profile"               on public.profiles;
drop policy if exists "Pod members see each other" on public.profiles;

create policy "Own profile"
  on public.profiles for all
  using (auth.uid() = id);

create policy "Pod members see each other"
  on public.profiles for select
  using (
    exists (
      select 1 from public.pod_members a
      join public.pod_members b on a.pod_id = b.pod_id
      where a.user_id = auth.uid() and b.user_id = profiles.id
    )
  );

-- pods
drop policy if exists "Members see their pods" on public.pods;
drop policy if exists "Auth users create pods"  on public.pods;

create policy "Members see their pods"
  on public.pods for select
  using (
    exists (
      select 1 from public.pod_members
      where pod_id = pods.id and user_id = auth.uid()
    )
  );

create policy "Auth users create pods"
  on public.pods for insert
  with check (auth.uid() = created_by);

-- pod_members
drop policy if exists "Members see pod membership" on public.pod_members;
drop policy if exists "Users join pods"             on public.pod_members;

create policy "Members see pod membership"
  on public.pod_members for select
  using (
    exists (
      select 1 from public.pod_members pm
      where pm.pod_id = pod_members.pod_id and pm.user_id = auth.uid()
    )
  );

create policy "Users join pods"
  on public.pod_members for insert
  with check (auth.uid() = user_id);

-- checkins
drop policy if exists "Own checkins"            on public.checkins;
drop policy if exists "Pod members see checkins" on public.checkins;

create policy "Own checkins"
  on public.checkins for all
  using (auth.uid() = user_id);

create policy "Pod members see checkins"
  on public.checkins for select
  using (
    exists (
      select 1 from public.pod_members
      where pod_id = checkins.pod_id and user_id = auth.uid()
    )
  );
