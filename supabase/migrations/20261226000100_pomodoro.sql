create table public.pomodoro_settings (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  focus_minutes integer not null default 25 check (focus_minutes between 1 and 180),
  short_break_minutes integer not null default 5 check (short_break_minutes between 1 and 60),
  long_break_minutes integer not null default 15 check (long_break_minutes between 1 and 120),
  sound_enabled boolean not null default false,
  timezone text not null default 'Europe/Ljubljana' check (char_length(timezone) between 1 and 80)
);
alter table public.pomodoro_settings enable row level security;
create policy own_settings on public.pomodoro_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.pomodoro_settings from anon, authenticated;
grant select, insert, update on public.pomodoro_settings to authenticated;

create table public.pomodoro_sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  kind text not null check (kind in ('focus','short_break','long_break')),
  started_at timestamptz not null,
  finished_at timestamptz not null,
  target_seconds integer not null check (target_seconds between 60 and 10800),
  duration_seconds integer not null check (duration_seconds > 0 and duration_seconds <= target_seconds),
  completed boolean not null,
  active_intervals jsonb not null check (jsonb_typeof(active_intervals) = 'array'),
  created_at timestamptz not null default now(),
  check (isfinite(started_at) and isfinite(finished_at) and finished_at >= started_at),
  check (not completed or duration_seconds = target_seconds)
);
create index pomodoro_sessions_user_finished on public.pomodoro_sessions(user_id, finished_at desc);
alter table public.pomodoro_sessions enable row level security;
create policy own_sessions on public.pomodoro_sessions for select to authenticated
  using (user_id = (select auth.uid()));
-- Only the validated, idempotent function below can write a session.
revoke all on public.pomodoro_sessions from anon, authenticated;
grant select on public.pomodoro_sessions to authenticated;

create function public.save_pomodoro_session(
  p_id uuid, p_subject_id uuid, p_kind text,
  p_started_at timestamptz, p_finished_at timestamptz,
  p_target_seconds integer, p_completed boolean, p_intervals jsonb
) returns void language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid(); item jsonb; start_ms numeric; end_ms numeric;
  previous_end numeric; total_ms numeric := 0; duration integer;
begin
  if actor is null then raise exception 'not_allowed'; end if;
  if p_id is null or p_kind is null or p_kind not in ('focus','short_break','long_break')
    or p_target_seconds is null or p_target_seconds < 60
    or p_target_seconds > (case p_kind when 'focus' then 10800 when 'short_break' then 3600 else 7200 end)
    or p_completed is null or p_started_at is null or p_finished_at is null
    or not isfinite(p_started_at) or not isfinite(p_finished_at) or p_finished_at < p_started_at
    or (p_kind = 'focus' and p_subject_id is null)
    or (p_kind <> 'focus' and p_subject_id is not null) then raise exception 'invalid_input'; end if;
  if jsonb_typeof(p_intervals) is distinct from 'array' then raise exception 'invalid_input'; end if;
  if jsonb_array_length(p_intervals) not between 1 and 1000 then raise exception 'invalid_input'; end if;
  previous_end := extract(epoch from p_started_at) * 1000;
  for item in select value from jsonb_array_elements(p_intervals) loop
    if jsonb_typeof(item->'start') is distinct from 'number'
      or jsonb_typeof(item->'end') is distinct from 'number' then raise exception 'invalid_input'; end if;
    start_ms := (item->>'start')::numeric; end_ms := (item->>'end')::numeric;
    if mod(start_ms,1) <> 0 or mod(end_ms,1) <> 0 or start_ms < previous_end
      or end_ms <= start_ms or end_ms > extract(epoch from p_finished_at) * 1000 then
      raise exception 'invalid_input';
    end if;
    total_ms := total_ms + end_ms - start_ms; previous_end := end_ms;
  end loop;
  duration := floor(total_ms / 1000)::integer;
  if duration < 1 or total_ms > p_target_seconds * 1000
    or (p_completed and total_ms <> p_target_seconds * 1000) then raise exception 'invalid_input'; end if;
  insert into public.pomodoro_sessions(id,user_id,subject_id,kind,started_at,finished_at,
    target_seconds,duration_seconds,completed,active_intervals)
  values(p_id,actor,p_subject_id,p_kind,p_started_at,p_finished_at,
    p_target_seconds,duration,p_completed,p_intervals)
  on conflict(id) do nothing;
end; $$;
revoke all on function public.save_pomodoro_session(uuid,uuid,text,timestamptz,timestamptz,integer,boolean,jsonb) from public, anon;
grant execute on function public.save_pomodoro_session(uuid,uuid,text,timestamptz,timestamptz,integer,boolean,jsonb) to authenticated;

create function public.pomodoro_totals() returns table(seconds bigint, cycles bigint)
language sql stable security invoker set search_path = '' as $$
  select coalesce(sum(duration_seconds),0)::bigint,
    count(*) filter(where completed)::bigint
  from public.pomodoro_sessions where user_id = (select auth.uid()) and kind = 'focus';
$$;
revoke all on function public.pomodoro_totals() from public, anon;
grant execute on function public.pomodoro_totals() to authenticated;
