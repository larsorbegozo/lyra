-- The first migration blocked every delete on review_events with a trigger. That also blocks the `on delete cascade`
-- from auth.users, so an account with events could never be deleted. Only the server removes data for good
-- (CLAUDE.md), and an account deletion is exactly that.
--
-- Apps still cannot delete or change events: they have no delete or update policy, and now no privilege either.
-- Updates stay blocked for everyone by the trigger from the first migration.

drop trigger review_events_no_delete on public.review_events;

revoke update, delete on public.review_events from anon, authenticated;
