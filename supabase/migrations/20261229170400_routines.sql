create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint routines_id_user_unique unique (id, user_id)
);

create table if not exists public.routine_steps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  routine_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  step_order integer not null check (step_order between 0 and 49),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint routine_steps_id_user_unique unique (id, user_id),
  constraint routine_steps_routine_order_unique unique (routine_id, step_order),
  constraint routine_steps_routine_owner_fk
    foreign key (routine_id, user_id)
    references public.routines (id, user_id)
    on delete cascade
);

create index if not exists routine_steps_user_routine_order_idx
  on public.routine_steps (user_id, routine_id, step_order, created_at);

create table if not exists public.routine_step_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  routine_step_id uuid not null,
  check_in_date date not null,
  completed_at timestamptz not null default pg_catalog.now(),
  constraint routine_step_check_ins_step_owner_fk
    foreign key (routine_step_id, user_id)
    references public.routine_steps (id, user_id)
    on delete cascade,
  constraint routine_step_check_ins_user_step_date_unique
    unique (user_id, routine_step_id, check_in_date)
);

create index if not exists routine_step_check_ins_user_date_idx
  on public.routine_step_check_ins (user_id, check_in_date);

alter table public.routines enable row level security;
alter table public.routine_steps enable row level security;
alter table public.routine_step_check_ins enable row level security;

grant select, insert, update, delete on public.routines to authenticated;
grant select, insert, update, delete on public.routine_steps to authenticated;
grant select, insert, update, delete on public.routine_step_check_ins to authenticated;

drop policy if exists "Users can access their own routines" on public.routines;
create policy "Users can access their own routines"
  on public.routines
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own routine steps"
  on public.routine_steps;
create policy "Users can access their own routine steps"
  on public.routine_steps
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own routine step check-ins"
  on public.routine_step_check_ins;
create policy "Users can access their own routine step check-ins"
  on public.routine_step_check_ins
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_routines_updated_at on public.routines;
create trigger set_routines_updated_at
  before update on public.routines
  for each row execute procedure public.set_daily_planning_updated_at();

drop trigger if exists set_routine_steps_updated_at on public.routine_steps;
create trigger set_routine_steps_updated_at
  before update on public.routine_steps
  for each row execute procedure public.set_daily_planning_updated_at();
