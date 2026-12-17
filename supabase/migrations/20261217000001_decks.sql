-- The learner's own decks and cards (docs/ARCHITECTURE.md, Mis mazos). Unlike the append-only tables these rows are edited:
-- between phones and the server the later `updated_at` wins. `received_at` is stamped on every write, so a phone reading
-- with its cursor sees edits too.

create table public.decks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  target_language text not null check (char_length(target_language) between 2 and 35),
  learner_language text not null check (char_length(learner_language) between 2 and 35),
  new_per_day integer not null check (new_per_day between 0 and 999),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  received_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.deck_cards (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  deck_id uuid not null,
  term text not null check (char_length(term) between 1 and 500),
  translations jsonb not null check (jsonb_typeof(translations) = 'array' and char_length(translations::text) <= 4000),
  hint text check (char_length(hint) <= 500),
  example text check (char_length(example) <= 500),
  example_translation text check (char_length(example_translation) <= 500),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  received_at timestamptz not null default now(),
  -- The owner is part of the key, so a card can only be in a deck of its own account.
  foreign key (deck_id, user_id) references public.decks (id, user_id) on delete cascade
);

create index decks_by_arrival on public.decks (user_id, received_at, id);
create index deck_cards_by_arrival on public.deck_cards (user_id, received_at, id);
create index deck_cards_by_deck on public.deck_cards (deck_id, user_id);

-- Premium is enforced here. Writing content needs an edit made while the account had Premium (a phone that was offline
-- may deliver it up to 30 days after Premium ended). Deleting never needs Premium.
create function public.guard_deck_write() returns trigger
language plpgsql set search_path = '' as $$
declare
  unchanging constant text[] := array['deleted_at', 'updated_at', 'received_at'];
  exists_already boolean;
begin
  new.received_at := now();
  if tg_op = 'UPDATE' then
    -- An older version arriving late changes nothing.
    if new.updated_at < old.updated_at then
      return null;
    end if;
    if new.deleted_at is not null and to_jsonb(new) - unchanging = to_jsonb(old) - unchanging then
      return new;
    end if;
  else
    -- An upsert of a row that is already here fires this first; the update it turns into is what gets judged.
    execute format('select exists (select 1 from public.%I where id = $1)', tg_table_name) into exists_already using new.id;
    if exists_already then
      return new;
    end if;
  end if;
  if auth.uid() is null or exists (
    select 1 from public.premium
    where user_id = auth.uid()
      and premium_until > now() - interval '30 days'
      and new.updated_at <= premium_until
  ) then
    return new;
  end if;
  raise exception 'Premium is needed to change decks' using errcode = 'insufficient_privilege';
end;
$$;

create trigger decks_guard before insert or update on public.decks
  for each row execute function public.guard_deck_write();
create trigger deck_cards_guard before insert or update on public.deck_cards
  for each row execute function public.guard_deck_write();

alter table public.decks enable row level security;
alter table public.deck_cards enable row level security;

create policy "Read own decks" on public.decks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Insert own decks" on public.decks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own decks" on public.decks
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Read own deck cards" on public.deck_cards
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Insert own deck cards" on public.deck_cards
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Update own deck cards" on public.deck_cards
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.decks, public.deck_cards from anon, authenticated;
-- Column by column, so received_at stays the server's. The app's upsert sets every column it names, hence update on all.
grant select on public.decks, public.deck_cards to authenticated;
grant insert (id, user_id, name, target_language, learner_language, new_per_day, created_at, updated_at, deleted_at) on public.decks to authenticated;
grant update (id, user_id, name, target_language, learner_language, new_per_day, created_at, updated_at, deleted_at) on public.decks to authenticated;
grant insert (id, user_id, deck_id, term, translations, hint, example, example_translation, created_at, updated_at, deleted_at) on public.deck_cards to authenticated;
grant update (id, user_id, deck_id, term, translations, hint, example, example_translation, created_at, updated_at, deleted_at) on public.deck_cards to authenticated;

-- The trash lasts 30 days, counted by the server's clock from when the deletion arrived. A deck takes its cards with it.
create function public.purge_deleted_decks() returns void
language sql set search_path = '' as $$
  delete from public.deck_cards where deleted_at is not null and received_at < now() - interval '30 days';
  delete from public.decks where deleted_at is not null and received_at < now() - interval '30 days';
$$;

revoke execute on function public.purge_deleted_decks() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('purge-deleted-decks', '17 4 * * *', 'select public.purge_deleted_decks()');
  end if;
end;
$$;
