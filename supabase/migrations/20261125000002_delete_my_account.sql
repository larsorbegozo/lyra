-- A learner deletes their own account. The app cannot delete rows in auth.users with its public key, so this function does
-- it on their behalf. Deleting the user cascades to review_events (`on delete cascade`, allowed since the previous
-- migration), so nothing of the learner remains on the server. Only the server removes data for good (CLAUDE.md), and this
-- is that path.
--
-- Deleting an account cannot be undone, so the server asks for proof that the person at the phone owns the email address,
-- not only that the phone holds a session: the token must come from signing in with an emailed code in the last 5 minutes.
-- The app asks for a fresh code first (design/DESIGN.md, Cuenta) and the check here makes that rule hold even if the app
-- is bypassed. The `amr` claim lists how the session was authenticated, each entry as {method, timestamp}; a plain token
-- refresh does not add a fresh sign-in, so an old session cannot pass.

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fresh_sign_in boolean;
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;

  select exists (
    select 1
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as entry
    -- An emailed code is reported as 'otp' or 'magiclink'; a brand-new address confirms with 'email/signup'.
    where entry ->> 'method' in ('otp', 'magiclink', 'email/signup')
      and to_timestamp((entry ->> 'timestamp')::double precision) > now() - interval '5 minutes'
  ) into fresh_sign_in;

  if not fresh_sign_in then
    raise exception 'sign in again with an emailed code to delete the account' using errcode = '42501';
  end if;

  delete from auth.users where id = uid;
end;
$$;

-- Functions are executable by everyone by default. Only a signed-in learner may call this one.
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
