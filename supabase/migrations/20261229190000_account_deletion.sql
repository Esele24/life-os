create or replace function public.delete_current_user_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication is required to delete an account.'
      using errcode = '28000';
  end if;

  delete from auth.users
  where id = current_user_id;

  if not found then
    raise exception 'The authenticated account no longer exists.'
      using errcode = '28000';
  end if;
end;
$$;

revoke all on function public.delete_current_user_account() from public;
revoke all on function public.delete_current_user_account() from anon;
grant execute on function public.delete_current_user_account() to authenticated;
