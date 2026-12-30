create table if not exists public.life_areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint life_areas_id_user_unique unique (id, user_id)
);

create unique index if not exists life_areas_user_title_unique_idx
  on public.life_areas (user_id, lower(title));

create table if not exists public.life_area_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  life_area_id uuid not null,
  assessment_date date not null,
  rating smallint not null check (rating between 1 and 10),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint life_area_ratings_area_owner_fk
    foreign key (life_area_id, user_id)
    references public.life_areas (id, user_id)
    on delete cascade,
  constraint life_area_ratings_user_area_date_unique
    unique (user_id, life_area_id, assessment_date)
);

create index if not exists life_area_ratings_user_date_idx
  on public.life_area_ratings (user_id, assessment_date);

alter table public.life_areas enable row level security;
alter table public.life_area_ratings enable row level security;

grant select, insert, update, delete on public.life_areas to authenticated;
grant select, insert, update, delete on public.life_area_ratings to authenticated;

drop policy if exists "Users can access their own life areas" on public.life_areas;
create policy "Users can access their own life areas"
  on public.life_areas
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own life area ratings"
  on public.life_area_ratings;
create policy "Users can access their own life area ratings"
  on public.life_area_ratings
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_life_areas_updated_at on public.life_areas;
create trigger set_life_areas_updated_at
  before update on public.life_areas
  for each row execute procedure public.set_daily_planning_updated_at();

drop trigger if exists set_life_area_ratings_updated_at on public.life_area_ratings;
create trigger set_life_area_ratings_updated_at
  before update on public.life_area_ratings
  for each row execute procedure public.set_daily_planning_updated_at();
