-- Contrarreloj (docs/ARCHITECTURE.md). Additive: the timed run an answer belongs to, and what a finished run was. No new
-- table, so the Row Level Security policies and the append-only triggers of both tables cover the new columns.

-- No foreign key: answers are uploaded before their run's row exists, and a run left early never gets one.
alter table public.review_events add column run_id uuid;

alter table public.study_sessions
  add column timed_clock text check (timed_clock in ('fixed-60', 'refill')),
  add column timed_format text,
  add column timed_seed text,
  add constraint study_sessions_timed_all_or_none check (num_nonnulls(timed_clock, timed_format, timed_seed) in (0, 3));
