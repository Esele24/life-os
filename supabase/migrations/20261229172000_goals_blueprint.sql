create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  why text not null default '' check (char_length(why) <= 1000),
  target_date date,
  status text not null default 'active'
    check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint goals_id_user_unique unique (id, user_id)
);

create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  target_date date,
  completed_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint goal_milestones_goal_owner_fk
    foreign key (goal_id, user_id)
    references public.goals (id, user_id)
    on delete cascade
);

create index if not exists goals_user_status_target_idx
  on public.goals (user_id, status, target_date, created_at);

create index if not exists goal_milestones_user_goal_target_idx
  on public.goal_milestones (user_id, goal_id, target_date, created_at);

alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;

grant select, insert, update, delete on public.goals to authenticated;
grant select, insert, update, delete on public.goal_milestones to authenticated;

drop policy if exists "Users can access their own goals" on public.goals;
create policy "Users can access their own goals"
  on public.goals
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own goal milestones"
  on public.goal_milestones;
create policy "Users can access their own goal milestones"
  on public.goal_milestones
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_goals_updated_at on public.goals;
create trigger set_goals_updated_at
  before update on public.goals
  for each row execute procedure public.set_daily_planning_updated_at();

drop trigger if exists set_goal_milestones_updated_at on public.goal_milestones;
create trigger set_goal_milestones_updated_at
  before update on public.goal_milestones
  for each row execute procedure public.set_daily_planning_updated_at();
