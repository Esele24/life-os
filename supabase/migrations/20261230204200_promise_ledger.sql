create table if not exists public.promises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  deadline date not null,
  reason text not null default '' check (char_length(reason) <= 1000),
  status text not null default 'In progress'
    check (status in ('Kept', 'In progress', 'Broken', 'Cancelled')),
  created_at timestamptz not null default pg_catalog.now(),
  completed_date date,
  reflection text not null default '' check (char_length(reflection) <= 1200),
  constraint promises_completion_status_check
    check ((status = 'Kept') = (completed_date is not null)),
  constraint promises_id_user_unique unique (id, user_id)
);

create index if not exists promises_user_deadline_created_idx
  on public.promises (user_id, deadline, created_at desc);

alter table public.promises enable row level security;

grant select, insert, update, delete on public.promises to authenticated;

drop policy if exists "Users can access their own promises"
  on public.promises;
create policy "Users can access their own promises"
  on public.promises
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
