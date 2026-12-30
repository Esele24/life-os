create table if not exists public.life_admin_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  notes text not null default '' check (char_length(notes) <= 1000),
  item_type text not null
    check (item_type in (
      'task',
      'appointment',
      'deadline',
      'important_date',
      'reminder',
      'errand',
      'renewal',
      'academic',
      'personal'
    )),
  due_date date not null,
  due_time time,
  priority text not null default 'normal'
    check (priority in ('low', 'normal', 'high')),
  recurrence text not null default 'none'
    check (recurrence in ('none', 'daily', 'weekly', 'monthly', 'yearly')),
  recurrence_anchor_day smallint
    check (recurrence_anchor_day between 1 and 31),
  completed_at timestamptz,
  last_completed_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint life_admin_items_id_user_unique unique (id, user_id)
);

create index if not exists life_admin_items_user_date_idx
  on public.life_admin_items (user_id, due_date, completed_at, priority);

alter table public.life_admin_items enable row level security;

grant select, insert, update, delete on public.life_admin_items to authenticated;

drop policy if exists "Users can access their own life admin items"
  on public.life_admin_items;
create policy "Users can access their own life admin items"
  on public.life_admin_items
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_life_admin_items_updated_at on public.life_admin_items;
create trigger set_life_admin_items_updated_at
  before update on public.life_admin_items
  for each row execute procedure public.set_daily_planning_updated_at();
