-- Where teaching starts in a pack, each time the learner's start point was decided (docs/ARCHITECTURE.md, Placement
-- test): by the placement test, by choosing a chapter or by starting from zero. Append-only; the latest row of a pack
-- wins. Synced so a restored phone keeps its start point.

create table public.placements (
  -- UUIDv7 made on the device; the server ignores an id it already has (idempotent upload).
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Pack and chapter ids are content ids from the app's packs. No foreign keys: packs are not synced rows.
  pack_id text not null,
  pack_version integer not null check (pack_version >= 1),
  start_chapter_id text not null,
  source text not null check (source in ('test', 'manual', 'from-zero')),
  decided_at timestamptz not null,
  local_date date not null,
  device_id text not null,
  received_at timestamptz not null default now()
);

create index placements_user_decided on public.placements (user_id, decided_at);

alter table public.placements enable row level security;

-- A learner reads and inserts only their own placements. There is deliberately no update or delete policy.
create policy "Read own placements" on public.placements
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own placements" on public.placements
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Apps have no privilege to change or remove a row either, and nobody can change one. Deleting stays possible only
-- through the cascade from auth.users, when an account is deleted.
revoke update, delete on public.placements from anon, authenticated;

create function public.placements_no_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'placements is append-only';
end;
$$;

create trigger placements_no_update before update on public.placements
  for each row execute function public.placements_no_update();
