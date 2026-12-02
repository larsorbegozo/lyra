-- What a learner chose for their profile: a name they wrote and an avatar (design/DESIGN.md §14 Profile). One row per
-- account that the learner edits, unlike the append-only tables: the latest choice wins. The app sends it when the choice
-- changes and reads it on a new phone, so the profile follows the account.

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- Up to 20 characters, trimmed by the app; empty when the learner wrote none.
  display_name text not null default '' check (char_length(display_name) <= 20),
  -- 'auto' (the initial of the name, drawn in stars) or one of the app's constellations. A format and not a list, so a
  -- new avatar in a later release needs no migration; the app reads a key it does not know as 'auto'.
  avatar text not null default 'auto' check (avatar ~ '^(auto|constellation-[0-9]{1,2})$'),
  -- When the learner made this choice, by the phone's clock (as a local_settings row's updated_at); the later choice
  -- wins between a phone and the server. received_at is the server's.
  updated_at timestamptz not null,
  received_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A learner reads, inserts and changes only their own row. There is no delete policy: the row goes with the account
-- (`on delete cascade`), and only the server removes data for good.
create policy "Read own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own profile" on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "Update own profile" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Grants are explicit, and an app can only touch the columns it owns: the server's clock stays as it is. The upsert the app
-- sends sets every column it names, `user_id` included, so that one needs the update grant too; the policies above keep it
-- the learner's own account.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (user_id, display_name, avatar, updated_at) on public.profiles to authenticated;
grant update (user_id, display_name, avatar, updated_at) on public.profiles to authenticated;
