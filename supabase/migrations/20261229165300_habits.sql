create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint habits_id_user_unique unique (id, user_id)
);

create table if not exists public.habit_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null,
  check_in_date date not null,
  completed_at timestamptz not null default pg_catalog.now(),
  constraint habit_check_ins_owner_fk
    foreign key (habit_id, user_id)
    references public.habits (id, user_id)
    on delete cascade,
  constraint habit_check_ins_user_habit_date_unique
    unique (user_id, habit_id, check_in_date)
);

create index if not exists habit_check_ins_user_date_idx
  on public.habit_check_ins (user_id, check_in_date);

alter table public.habits enable row level security;
alter table public.habit_check_ins enable row level security;

grant select, insert, update, delete on public.habits to authenticated;
grant select, insert, update, delete on public.habit_check_ins to authenticated;

drop policy if exists "Users can access their own habits" on public.habits;
create policy "Users can access their own habits"
  on public.habits
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own habit check-ins"
  on public.habit_check_ins;
create policy "Users can access their own habit check-ins"
  on public.habit_check_ins
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_habits_updated_at on public.habits;
create trigger set_habits_updated_at
  before update on public.habits
  for each row execute procedure public.set_daily_planning_updated_at();
