alter table public.daily_reflections
  add column if not exists feeling text not null default ''
    check (char_length(feeling) <= 2000),
  add column if not exists gratitude text not null default ''
    check (char_length(gratitude) <= 2000),
  add column if not exists challenges text not null default ''
    check (char_length(challenges) <= 2000),
  add column if not exists shortcomings text not null default ''
    check (char_length(shortcomings) <= 2000),
  add column if not exists promises_kept text
    check (
      promises_kept is null or promises_kept in ('yes', 'partly', 'no')
    );
