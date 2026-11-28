-- Each part of a word group a learner opened (docs/ARCHITECTURE.md, Word groups and keys): with a free pick, with a key
-- or by the placement test. Keys are derived from these and the answers, never stored. Append-only, like review_events.

create table public.part_unlocks (
  -- UUIDv7 made on the device; the server ignores an id it already has (idempotent upload).
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Pack and part ids are content ids from the app's packs. No foreign keys: packs are not synced rows.
  pack_id text not null,
  pack_version integer not null check (pack_version >= 1),
  part_id text not null,
  source text not null check (source in ('starter', 'key', 'placement')),
  unlocked_at timestamptz not null,
  -- The learner's local calendar date, never derived from unlocked_at.
  local_date date not null,
  device_id text not null,
  received_at timestamptz not null default now()
);

-- A restore reads in this order.
create index part_unlocks_user_received on public.part_unlocks (user_id, received_at, id);

alter table public.part_unlocks enable row level security;

-- A learner reads and inserts only their own unlocks. There is deliberately no update or delete policy.
create policy "Read own part unlocks" on public.part_unlocks
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own part unlocks" on public.part_unlocks
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Apps have no privilege to change or remove a row either, and nobody can change one. Deleting stays possible only
-- through the cascade from auth.users, when an account is deleted.
revoke update, delete on public.part_unlocks from anon, authenticated;

create function public.part_unlocks_no_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'part_unlocks is append-only';
end;
$$;

create trigger part_unlocks_no_update before update on public.part_unlocks
  for each row execute function public.part_unlocks_no_update();
