create function public.current_user_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select private.is_admin() $$;
revoke all on function public.current_user_is_admin() from public, anon;
grant execute on function public.current_user_is_admin() to authenticated;

create table private.account_delete_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz not null,
  attempts integer not null
);
alter table private.account_delete_attempts enable row level security;
revoke all on private.account_delete_attempts from public, anon, authenticated;

create function public.claim_account_delete_attempt(p_user_id uuid) returns boolean
language sql security definer set search_path = ''
as $$
  with claim as (
    insert into private.account_delete_attempts as a (user_id, started_at, attempts)
      values (p_user_id, statement_timestamp(), 1)
    on conflict (user_id) do update
      set started_at = case when a.started_at <= statement_timestamp() - interval '15 minutes'
                           then statement_timestamp() else a.started_at end,
          attempts = case when a.started_at <= statement_timestamp() - interval '15 minutes'
                         then 1 else a.attempts + 1 end
    where a.attempts < 5 or a.started_at <= statement_timestamp() - interval '15 minutes'
    returning 1
  )
  select exists (select 1 from claim);
$$;
revoke all on function public.claim_account_delete_attempt(uuid) from public, anon, authenticated;
grant execute on function public.claim_account_delete_attempt(uuid) to service_role;
