-- The answers to the cards of a learner's own decks, synced from devices (docs/ARCHITECTURE.md, Mis mazos). Append-only,
-- like review_events. Not gated by Premium: an answer given while it was active must still reach the server after it ends.

create table public.deck_review_events (
  -- UUIDv7 made on the device; the server ignores an id it already has (idempotent upload).
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- No foreign key: a card leaves for good after its time in the trash, and its answers stay.
  card_id uuid not null,
  exercise_type text not null check (char_length(exercise_type) between 1 and 100),
  -- Null is an answer that schedules nothing: the first two rounds of a new card.
  rating text check (rating in ('again', 'hard', 'good', 'easy')),
  correct boolean not null,
  hints_used integer not null check (hints_used >= 0),
  response_time_ms integer not null check (response_time_ms >= 0),
  answered_at timestamptz not null,
  local_date date not null,
  device_id text not null check (char_length(device_id) between 1 and 100),
  target_language text not null check (char_length(target_language) between 1 and 35),
  learner_language text not null check (char_length(learner_language) between 1 and 35),
  received_at timestamptz not null default now()
);

-- A restore reads in this order.
create index deck_review_events_user_received on public.deck_review_events (user_id, received_at, id);

alter table public.deck_review_events enable row level security;

create policy "Read own deck review events" on public.deck_review_events
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own deck review events" on public.deck_review_events
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Apps cannot change or remove a row, and nobody can change one. Deleting stays possible only through the cascade from
-- auth.users, when an account is deleted.
revoke all on public.deck_review_events from anon;
revoke update, delete, truncate on public.deck_review_events from authenticated;

create trigger deck_review_events_no_update before update on public.deck_review_events
  for each row execute function public.review_events_append_only();

create trigger deck_review_events_received_at before insert on public.deck_review_events
  for each row execute function public.set_received_at();

-- A finished deck session is a study session like any other, for the streak. This says which deck it was, so the path
-- can leave it out. No foreign key, for the same reason as card_id.
alter table public.study_sessions add column deck_id uuid;
