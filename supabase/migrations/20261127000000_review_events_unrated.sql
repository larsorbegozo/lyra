-- A review event may have no rating: a placement test answer is stored like any answer but schedules nothing
-- (docs/ARCHITECTURE.md, Placement test). Additive: every existing row keeps its rating, and the check still refuses an
-- unknown rating (a NULL passes a check constraint, which is what is wanted here). RLS and the append-only triggers
-- are unchanged.
alter table public.review_events alter column rating drop not null;
