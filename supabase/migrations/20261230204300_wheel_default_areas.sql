alter table public.life_areas
  add column if not exists sort_order integer not null default 1000
  check (sort_order >= 0);

create index if not exists life_areas_user_order_idx
  on public.life_areas (user_id, sort_order, created_at);

create or replace function public.create_default_life_areas_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.life_areas (user_id, title, sort_order)
  values
    (new.id, 'Physical health', 0),
    (new.id, 'Intellectual development', 1),
    (new.id, 'Spiritual life', 2),
    (new.id, 'Finances', 3),
    (new.id, 'Career', 4),
    (new.id, 'Romantic relationship', 5),
    (new.id, 'Friendships', 6),
    (new.id, 'Personal growth', 7),
    (new.id, 'Home and environment', 8),
    (new.id, 'Recreation and enjoyment', 9)
  on conflict (user_id, lower(title)) do nothing;

  return new;
end;
$$;

revoke all on function public.create_default_life_areas_for_new_user() from public;
grant execute on function public.create_default_life_areas_for_new_user()
  to supabase_auth_admin;

drop trigger if exists on_auth_user_created_life_areas on auth.users;
create trigger on_auth_user_created_life_areas
  after insert on auth.users
  for each row execute procedure public.create_default_life_areas_for_new_user();

insert into public.life_areas (user_id, title, sort_order)
select users.id, areas.title, areas.sort_order
from auth.users as users
cross join (
  values
    ('Physical health', 0),
    ('Intellectual development', 1),
    ('Spiritual life', 2),
    ('Finances', 3),
    ('Career', 4),
    ('Romantic relationship', 5),
    ('Friendships', 6),
    ('Personal growth', 7),
    ('Home and environment', 8),
    ('Recreation and enjoyment', 9)
) as areas(title, sort_order)
on conflict (user_id, lower(title)) do nothing;
