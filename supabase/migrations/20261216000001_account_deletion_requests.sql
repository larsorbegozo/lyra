-- Deleting an account needs a code that was asked for in order to delete it. Until now any sign-in with an emailed code in
-- the last 5 minutes was enough, so whoever held the session right after an ordinary sign-in could delete the account.
--
-- The app first records that it is asking (`request_account_deletion`), then has the code emailed. The server accepts only
-- a sign-in that happened after that request. `check_account_deletion` answers without deleting, so the app can ask before
-- it removes the profile photo, and `delete_my_account` asks again itself.

create table public.account_deletion_requests (
  user_id uuid primary key references auth.users (id) on delete cascade,
  requested_at timestamptz not null
);

-- No policies and no privileges on purpose: only the functions below read or write it.
alter table public.account_deletion_requests enable row level security;
revoke all on public.account_deletion_requests from anon, authenticated;

create function public.request_account_deletion() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  insert into public.account_deletion_requests (user_id, requested_at) values (auth.uid(), now())
  on conflict (user_id) do update set requested_at = excluded.requested_at;
end;
$$;

create function public.check_account_deletion() returns void
language plpgsql security definer set search_path = '' as $$
declare
  asked timestamptz;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select requested_at into asked
  from public.account_deletion_requests
  where user_id = auth.uid() and requested_at > now() - interval '15 minutes'
  for update;

  if asked is null or not exists (
    select 1
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as entry
    where entry ->> 'method' in ('otp', 'magiclink', 'email/signup')
      and to_timestamp((entry ->> 'timestamp')::double precision) > now() - interval '5 minutes'
      -- The claim is in whole seconds.
      and to_timestamp((entry ->> 'timestamp')::double precision) >= date_trunc('second', asked)
  ) then
    raise exception 'ask for a deletion code and sign in with it to delete the account' using errcode = '42501';
  end if;
end;
$$;

-- The request goes with the account (`on delete cascade`), which is what makes it single use.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.check_account_deletion();
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.request_account_deletion() from public, anon;
revoke execute on function public.check_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.check_account_deletion() to authenticated;
