-- Until when an account has Premium (docs/ARCHITECTURE.md, Mis mazos). One row per account that has ever had it. There are
-- no payments yet: rows are written by hand from the dashboard, and an app can only read its own.

create table public.premium (
  user_id uuid primary key references auth.users (id) on delete cascade,
  premium_until timestamptz not null
);

alter table public.premium enable row level security;

create policy "Read own premium" on public.premium
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.premium from anon, authenticated;
grant select on public.premium to authenticated;
