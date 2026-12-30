alter table public.profiles
  add column if not exists dashboard_layout jsonb not null
    default '{"order":["focus","progress","year","week","schedule","identity","reflection"],"visible":["focus","progress","year","week","schedule","identity","reflection"]}'::jsonb;

alter table public.profiles
  drop constraint if exists profiles_dashboard_layout_object_check;

alter table public.profiles
  add constraint profiles_dashboard_layout_object_check
  check (pg_catalog.jsonb_typeof(dashboard_layout) = 'object');
