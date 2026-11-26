-- What each account accepted: which version of the terms and privacy policy (which also confirms the minimum age), and
-- when. A record of consent, so it is append-only: accepting again, or accepting a newer version, adds a row.

create table public.terms_acceptances (
  -- UUIDv7 made on the device; the server ignores an id it already has (idempotent upload).
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The effective date of the accepted pages, as YYYY-MM-DD.
  terms_version text not null check (terms_version ~ '^\d{4}-\d{2}-\d{2}$'),
  -- The device's clock when the box was ticked; received_at is the server's.
  accepted_at timestamptz not null,
  received_at timestamptz not null default now()
);

create index terms_acceptances_user on public.terms_acceptances (user_id);

alter table public.terms_acceptances enable row level security;

-- A learner reads and inserts only their own acceptances. There is deliberately no update or delete policy.
create policy "Read own terms acceptances" on public.terms_acceptances
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own terms acceptances" on public.terms_acceptances
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Apps have no privilege to change or remove a row either, and nobody can change one. Deleting stays possible only
-- through the cascade from auth.users, when an account is deleted.
revoke update, delete on public.terms_acceptances from anon, authenticated;

create function public.terms_acceptances_no_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'terms_acceptances is append-only';
end;
$$;

create trigger terms_acceptances_no_update before update on public.terms_acceptances
  for each row execute function public.terms_acceptances_no_update();
