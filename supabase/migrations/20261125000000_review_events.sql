-- Review events, synced from devices. Append-only, like the device table: a row is inserted once and never changed.
-- Cards, streaks and every stat are derived from these rows on the device, so the server stores events only.

create table public.review_events (
  -- UUIDv7 made on the device; the server ignores an id it already has (idempotent upload).
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The stable word id from the pack. No foreign key: packs are content, not synced rows.
  word_id text not null,
  exercise_type text not null,
  rating text not null check (rating in ('again', 'hard', 'good', 'easy')),
  correct boolean not null,
  hints_used integer not null check (hints_used >= 0),
  response_time_ms integer not null check (response_time_ms >= 0),
  answered_at timestamptz not null,
  -- The learner's local calendar date, never derived from answered_at.
  local_date date not null,
  device_id text not null,
  target_language text not null,
  learner_language text not null,
  pack_version integer not null check (pack_version >= 1),
  received_at timestamptz not null default now()
);

create index review_events_user_answered on public.review_events (user_id, answered_at);

alter table public.review_events enable row level security;

-- A learner reads and inserts only their own events. There is deliberately no update or delete policy.
create policy "Read own review events" on public.review_events
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Insert own review events" on public.review_events
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Append-only is enforced by the database too, for the service role as well.
create function public.review_events_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'review_events is append-only';
end;
$$;

create trigger review_events_no_update before update on public.review_events
  for each row execute function public.review_events_append_only();
create trigger review_events_no_delete before delete on public.review_events
  for each row execute function public.review_events_append_only();
