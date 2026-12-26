create table public.personal_calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  location text not null default '' check (char_length(location) <= 200),
  starts_at timestamptz not null check (isfinite(starts_at)),
  ends_at timestamptz not null check (isfinite(ends_at)),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '366 days')
);
create index personal_calendar_events_user_start on public.personal_calendar_events(user_id, starts_at);
alter table public.personal_calendar_events enable row level security;
create policy own_calendar_events on public.personal_calendar_events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.personal_calendar_events from anon, authenticated;
grant select, insert, update, delete on public.personal_calendar_events to authenticated;
