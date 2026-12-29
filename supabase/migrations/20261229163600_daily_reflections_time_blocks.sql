create extension if not exists btree_gist with schema extensions;

create table if not exists public.daily_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reflection_date date not null,
  wins text not null default '' check (char_length(wins) <= 2000),
  lessons text not null default '' check (char_length(lessons) <= 2000),
  tomorrow_focus text not null default '' check (char_length(tomorrow_focus) <= 2000),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint daily_reflections_user_date_unique unique (user_id, reflection_date)
);

create table if not exists public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  scheduled_date date not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  details text not null default '' check (char_length(details) <= 1000),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint time_blocks_positive_duration check (start_time < end_time),
  constraint time_blocks_user_day_no_overlap
    exclude using gist (
      user_id extensions.gist_uuid_ops with =,
      (pg_catalog.tsrange(
        scheduled_date + start_time,
        scheduled_date + end_time,
        '[)'
      )) with &&
    )
);

create index if not exists time_blocks_user_date_start_idx
  on public.time_blocks (user_id, scheduled_date, start_time);

alter table public.daily_reflections enable row level security;
alter table public.time_blocks enable row level security;

grant select, insert, update, delete on public.daily_reflections to authenticated;
grant select, insert, update, delete on public.time_blocks to authenticated;

drop policy if exists "Users can access their own daily reflections"
  on public.daily_reflections;
create policy "Users can access their own daily reflections"
  on public.daily_reflections
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own time blocks" on public.time_blocks;
create policy "Users can access their own time blocks"
  on public.time_blocks
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_daily_reflections_updated_at on public.daily_reflections;
create trigger set_daily_reflections_updated_at
  before update on public.daily_reflections
  for each row execute procedure public.set_daily_planning_updated_at();

drop trigger if exists set_time_blocks_updated_at on public.time_blocks;
create trigger set_time_blocks_updated_at
  before update on public.time_blocks
  for each row execute procedure public.set_daily_planning_updated_at();
