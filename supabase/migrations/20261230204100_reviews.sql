create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  review_type text not null
    check (review_type in ('weekly', 'monthly', 'quarterly', 'annual')),
  period_start date not null,
  answers jsonb not null default '{}'::jsonb
    check (jsonb_typeof(answers) = 'object'),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint reviews_user_type_period_unique
    unique (user_id, review_type, period_start)
);

alter table public.reviews enable row level security;

grant select, insert, update, delete on public.reviews to authenticated;

drop policy if exists "Users can access their own reviews" on public.reviews;
create policy "Users can access their own reviews"
  on public.reviews
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists set_reviews_updated_at on public.reviews;
create trigger set_reviews_updated_at
  before update on public.reviews
  for each row execute procedure public.set_daily_planning_updated_at();
