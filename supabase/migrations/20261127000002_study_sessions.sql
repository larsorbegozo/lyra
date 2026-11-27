-- The study sessions a learner finished, synced from devices: what the streak counts (docs/ARCHITECTURE.md, Streak and
-- daily goal). Append-only, like review_events: a row is inserted once and never changed.

create table public.study_sessions (
  -- UUIDv7 made on the device; the server ignores an id it already has (idempotent upload).
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  completed_at timestamptz not null,
  -- The learner's local calendar date, never derived from completed_at.
  local_date date not null,
  -- First-try answers the session stored.
  answers integer not null check (answers >= 1),
  device_id text not null,
  target_language text not null,
  learner_language text not null,
  received_at timestamptz not null default now()
);

-- A restore reads in this order.
create index study_sessions_user_received on public.study_sessions (user_id, received_at, id);

alter table public.study_sessions enable row level security;

-- A learner reads and inserts only their own sessions. There is deliberately no update or delete policy.
create policy "Read own study sessions" on public.study_sessions
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own study sessions" on public.study_sessions
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Apps have no privilege to change or remove a row either, and nobody can change one. Deleting stays possible only
-- through the cascade from auth.users, when an account is deleted.
revoke update, delete on public.study_sessions from anon, authenticated;

create function public.study_sessions_no_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'study_sessions is append-only';
end;
$$;

create trigger study_sessions_no_update before update on public.study_sessions
  for each row execute function public.study_sessions_no_update();
