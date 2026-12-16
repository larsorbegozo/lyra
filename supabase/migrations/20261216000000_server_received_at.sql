-- `received_at` is when the server got the row: restores page through it and the consent ledger relies on it. It was only
-- a column default, so a client with INSERT on the table could send its own value. These tables now stamp it themselves.
-- `profiles` needs none: its column grants already leave received_at out.

create function public.set_received_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.received_at := now();
  return new;
end;
$$;

create trigger review_events_received_at before insert on public.review_events
  for each row execute function public.set_received_at();
create trigger terms_acceptances_received_at before insert on public.terms_acceptances
  for each row execute function public.set_received_at();
create trigger placements_received_at before insert on public.placements
  for each row execute function public.set_received_at();
create trigger study_sessions_received_at before insert on public.study_sessions
  for each row execute function public.set_received_at();
create trigger part_unlocks_received_at before insert on public.part_unlocks
  for each row execute function public.set_received_at();
