create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_date date not null,
  intention text not null default '' check (char_length(intention) <= 1000),
  priority_one text not null default '' check (char_length(priority_one) <= 160),
  priority_two text not null default '' check (char_length(priority_two) <= 160),
  priority_three text not null default '' check (char_length(priority_three) <= 160),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint daily_plans_user_date_unique unique (user_id, plan_date)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  details text not null default '' check (char_length(details) <= 1000),
  scheduled_date date not null,
  due_time time,
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high')),
  completed_at timestamptz,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index if not exists tasks_user_date_order_idx
  on public.tasks (user_id, scheduled_date, due_time, sort_order, created_at);

alter table public.daily_plans enable row level security;
alter table public.tasks enable row level security;

grant select, insert, update, delete on public.daily_plans to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

drop policy if exists "Users can access their own daily plans" on public.daily_plans;
create policy "Users can access their own daily plans"
  on public.daily_plans
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own tasks" on public.tasks;
create policy "Users can access their own tasks"
  on public.tasks
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.set_daily_planning_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_daily_plans_updated_at on public.daily_plans;
create trigger set_daily_plans_updated_at
  before update on public.daily_plans
  for each row execute procedure public.set_daily_planning_updated_at();

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
  before update on public.tasks
  for each row execute procedure public.set_daily_planning_updated_at();
