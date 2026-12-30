create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  why text not null default '' check (char_length(why) <= 1000),
  start_date date not null,
  end_date date not null,
  status text not null default 'active'
    check (status in ('active', 'completed', 'archived')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint challenges_date_order_check check (end_date >= start_date),
  constraint challenges_id_user_unique unique (id, user_id)
);

create table if not exists public.challenge_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_id uuid not null,
  check_in_date date not null,
  checked_in_at timestamptz not null default pg_catalog.now(),
  constraint challenge_check_ins_challenge_owner_fk
    foreign key (challenge_id, user_id)
    references public.challenges (id, user_id)
    on delete cascade,
  constraint challenge_check_ins_user_challenge_date_unique
    unique (user_id, challenge_id, check_in_date)
);

create table if not exists public.challenge_goal_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_id uuid not null,
  goal_id uuid not null,
  created_at timestamptz not null default pg_catalog.now(),
  constraint challenge_goal_links_challenge_unique unique (challenge_id),
  constraint challenge_goal_links_challenge_owner_fk
    foreign key (challenge_id, user_id)
    references public.challenges (id, user_id)
    on delete cascade,
  constraint challenge_goal_links_goal_owner_fk
    foreign key (goal_id, user_id)
    references public.goals (id, user_id)
    on delete cascade
);

create index if not exists challenges_user_status_dates_idx
  on public.challenges (user_id, status, start_date, end_date, created_at);

create index if not exists challenge_check_ins_user_challenge_date_idx
  on public.challenge_check_ins (user_id, challenge_id, check_in_date);

create index if not exists challenge_goal_links_user_challenge_idx
  on public.challenge_goal_links (user_id, challenge_id);

alter table public.challenges enable row level security;
alter table public.challenge_check_ins enable row level security;
alter table public.challenge_goal_links enable row level security;

grant select, insert, update, delete on public.challenges to authenticated;
grant select, insert, update, delete on public.challenge_check_ins to authenticated;
grant select, insert, update, delete on public.challenge_goal_links to authenticated;

drop policy if exists "Users can access their own challenges"
  on public.challenges;
create policy "Users can access their own challenges"
  on public.challenges
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own challenge check-ins"
  on public.challenge_check_ins;
create policy "Users can access their own challenge check-ins"
  on public.challenge_check_ins
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can access their own challenge goal links"
  on public.challenge_goal_links;
create policy "Users can access their own challenge goal links"
  on public.challenge_goal_links
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_challenges_updated_at on public.challenges;
create trigger set_challenges_updated_at
  before update on public.challenges
  for each row execute procedure public.set_daily_planning_updated_at();
