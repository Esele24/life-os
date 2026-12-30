create table if not exists public.quarter_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  quarter_number integer not null check (quarter_number between 1 and 4),
  focus text not null default '' check (char_length(focus) <= 1000),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint quarter_plans_user_year_quarter_unique
    unique (user_id, year, quarter_number),
  constraint quarter_plans_id_user_unique unique (id, user_id)
);

create table if not exists public.quarter_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quarter_plan_id uuid not null,
  goal_id uuid not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint quarter_goals_plan_goal_unique
    unique (quarter_plan_id, goal_id),
  constraint quarter_goals_plan_owner_fk
    foreign key (quarter_plan_id, user_id)
    references public.quarter_plans (id, user_id)
    on delete cascade,
  constraint quarter_goals_goal_owner_fk
    foreign key (goal_id, user_id)
    references public.goals (id, user_id)
    on delete cascade
);

create index if not exists quarter_goals_user_plan_idx
  on public.quarter_goals (user_id, quarter_plan_id, created_at);

alter table public.quarter_plans enable row level security;
alter table public.quarter_goals enable row level security;

grant select, insert, update, delete on public.quarter_plans to authenticated;
grant select, insert, update, delete on public.quarter_goals to authenticated;

drop policy if exists "Users can access their own quarter plans"
  on public.quarter_plans;
create policy "Users can access their own quarter plans"
  on public.quarter_plans
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own quarter goals"
  on public.quarter_goals;
create policy "Users can access their own quarter goals"
  on public.quarter_goals
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_quarter_plans_updated_at on public.quarter_plans;
create trigger set_quarter_plans_updated_at
  before update on public.quarter_plans
  for each row execute procedure public.set_daily_planning_updated_at();
