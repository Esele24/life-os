create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  year_theme text not null default 'THE YEAR OF BECOMING'
    check (char_length(year_theme) between 1 and 80),
  word_for_year text not null default 'BECOMING'
    check (char_length(word_for_year) between 1 and 40),
  personal_declaration text not null default
    'I want to become a man who trusts himself, keeps his promises, is consistent, physically strong, spiritually grounded, intellectually developed, financially responsible and professionally competent. I want to treat my girlfriend well, lead effectively, develop meaningful relationships, create value and build something of my own. I want to grow in capacity across every area of my life.'
    check (char_length(personal_declaration) <= 2000),
  currency_code text not null default 'NGN'
    check (currency_code ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table public.profiles enable row level security;

grant select, update on public.profiles to authenticated;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    pg_catalog.left(
      coalesce(new.raw_user_meta_data ->> 'display_name', ''),
      80
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public;
grant execute on function public.create_profile_for_new_user() to supabase_auth_admin;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

insert into public.profiles (id, display_name)
select
  users.id,
  pg_catalog.left(coalesce(users.raw_user_meta_data ->> 'display_name', ''), 80)
from auth.users as users
on conflict (id) do nothing;

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_profile_updated_at();
