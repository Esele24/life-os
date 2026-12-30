alter table public.tasks
  add column if not exists goal_id uuid;

alter table public.tasks
  drop constraint if exists tasks_goal_owner_fk;

alter table public.tasks
  add constraint tasks_goal_owner_fk
  foreign key (goal_id, user_id)
  references public.goals (id, user_id)
  on delete set null (goal_id);

create index if not exists tasks_user_goal_date_idx
  on public.tasks (user_id, goal_id, scheduled_date);
