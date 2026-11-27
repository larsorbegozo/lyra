-- Basic analytics for the closed test (docs/ARCHITECTURE.md, Analytics): retention and sessions, computed on demand from
-- the review events learners already sync. The app sends nothing new and no analytics tool is involved.
--
-- The functions live in their own `analytics` schema, which the Supabase API does not expose, and only the service role
-- may use it. They are read from the dashboard's SQL editor, never by the app or a learner. Every number comes from
-- `public.review_events`, so a deleted account (its events cascade away) disappears from the results too.
--
-- Days are the learner's own local calendar dates (`local_date`), never UTC timestamps (CLAUDE.md).

create schema analytics;

revoke all on schema analytics from public, anon, authenticated;
grant usage on schema analytics to service_role;

-- Day-N retention per cohort. A learner's cohort is the first local date they answered anything; they count as retained on
-- day N if they answered anything on exactly cohort + N. A day that has not ended yet (by the server's date) is null, not
-- zero, so a young cohort never looks like it churned.
create function analytics.retention()
returns table (
  cohort_date date,
  learners integer,
  day_1 integer,
  day_7 integer,
  day_14 integer
)
language sql stable set search_path = '' as $$
  with days as (
    select distinct user_id, local_date from public.review_events
  ),
  firsts as (
    select user_id, min(local_date) as cohort_date from days group by user_id
  ),
  offsets as (
    select f.cohort_date, f.user_id, d.local_date - f.cohort_date as day
    from firsts f join days d using (user_id)
  )
  select
    cohort_date,
    count(distinct user_id)::integer,
    case when cohort_date + 1 < current_date then (count(distinct user_id) filter (where day = 1))::integer end,
    case when cohort_date + 7 < current_date then (count(distinct user_id) filter (where day = 7))::integer end,
    case when cohort_date + 14 < current_date then (count(distinct user_id) filter (where day = 14))::integer end
  from offsets
  group by cohort_date
  order by cohort_date;
$$;

-- Events carry no session id, so a session is a run of one learner's answers with no pause longer than `gap` between two
-- of them. The default (30 minutes) is far longer than any pause inside a game session and shorter than the time between
-- two separate study moments. A session belongs to the local date of its first answer.
create function analytics.sessions(gap interval default interval '30 minutes')
returns table (
  user_id uuid,
  session_number integer,
  local_date date,
  started_at timestamptz,
  ended_at timestamptz,
  answers integer
)
language sql stable set search_path = '' as $$
  with ordered as (
    select
      e.id,
      e.user_id,
      e.local_date,
      e.answered_at,
      e.answered_at - lag(e.answered_at) over (partition by e.user_id order by e.answered_at, e.id) as pause
    from public.review_events e
  ),
  numbered as (
    select
      o.*,
      (count(*) filter (where o.pause is null or o.pause > gap)
        over (partition by o.user_id order by o.answered_at, o.id rows unbounded preceding))::integer as session_number
    from ordered o
  )
  select
    n.user_id,
    n.session_number,
    (array_agg(n.local_date order by n.answered_at))[1],
    min(n.answered_at),
    max(n.answered_at),
    count(*)::integer
  from numbered n
  group by n.user_id, n.session_number
  order by n.user_id, n.session_number;
$$;

-- One row per local date: how many learners studied, in how many sessions, and how long a typical session lasted (from the
-- first answer to the last, so the time spent reading the first exercise is not counted).
create function analytics.daily_activity(gap interval default interval '30 minutes')
returns table (
  local_date date,
  learners integer,
  sessions integer,
  answers integer,
  median_session_minutes numeric
)
language sql stable set search_path = '' as $$
  select
    s.local_date,
    count(distinct s.user_id)::integer,
    count(*)::integer,
    sum(s.answers)::integer,
    round((percentile_cont(0.5) within group (
      order by extract(epoch from s.ended_at - s.started_at)
    ) / 60)::numeric, 1)
  from analytics.sessions(gap) s
  group by s.local_date
  order by s.local_date;
$$;

-- One row per learner, to see who is still studying during the closed test. Accounts appear by their id only.
create function analytics.learner_activity(gap interval default interval '30 minutes')
returns table (
  user_id uuid,
  first_day date,
  last_day date,
  active_days integer,
  sessions integer,
  answers integer
)
language sql stable set search_path = '' as $$
  select
    s.user_id,
    min(s.local_date),
    max(s.local_date),
    (select count(distinct e.local_date)::integer from public.review_events e where e.user_id = s.user_id),
    count(*)::integer,
    sum(s.answers)::integer
  from analytics.sessions(gap) s
  group by s.user_id
  order by min(s.local_date), s.user_id;
$$;

-- Functions are executable by everyone by default. Only the service role may run these, on top of the schema's own lock.
revoke execute on all functions in schema analytics from public, anon, authenticated;
grant execute on all functions in schema analytics to service_role;
