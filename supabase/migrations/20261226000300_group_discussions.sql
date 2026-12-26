create table public.polls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  question text not null check (char_length(trim(question)) between 3 and 200),
  kind text not null check (kind in ('text','schedule')),
  multiple boolean not null default false,
  closes_at timestamptz not null check (isfinite(closes_at)),
  event_id uuid unique references public.group_events(id) deferrable initially deferred,
  revision integer not null default 0,
  created_at timestamptz not null default now()
);
create index polls_group on public.polls(group_id, created_at desc);
create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 160),
  starts_at timestamptz,
  ends_at timestamptz,
  location text not null default '' check (char_length(location) <= 200),
  check ((starts_at is null and ends_at is null) or
    (starts_at is not null and ends_at is not null and isfinite(starts_at) and isfinite(ends_at) and ends_at > starts_at))
);
create index poll_options_poll on public.poll_options(poll_id);
create table public.poll_votes (
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (poll_id, option_id, user_id)
);
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 160),
  body text not null check (char_length(trim(body)) between 3 and 10000),
  accepted_answer_id uuid,
  created_at timestamptz not null default now()
);
create index questions_group on public.questions(group_id, created_at desc);
create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 3 and 10000),
  created_at timestamptz not null default now(),
  unique (question_id, id)
);
alter table public.questions add constraint accepted_answer_same_question
  foreign key (id, accepted_answer_id) references public.answers(question_id, id)
  deferrable initially deferred;
create table public.question_votes (
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  value integer not null check (value in (-1,1)),
  primary key (question_id,user_id)
);
create table public.answer_votes (
  answer_id uuid not null references public.answers(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  value integer not null check (value in (-1,1)),
  primary key (answer_id,user_id)
);
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  unique (group_id,name)
);
create table public.question_tags (
  question_id uuid not null references public.questions(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (question_id,tag_id)
);

alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.question_votes enable row level security;
alter table public.answer_votes enable row level security;
alter table public.tags enable row level security;
alter table public.question_tags enable row level security;
create policy polls_read on public.polls for select to authenticated using (private.is_group_member(group_id));
create policy options_read on public.poll_options for select to authenticated using
  (exists(select 1 from public.polls p where p.id=poll_id and private.is_group_member(p.group_id)));
create policy votes_read on public.poll_votes for select to authenticated using
  (exists(select 1 from public.polls p where p.id=poll_id and private.is_group_member(p.group_id)));
create policy questions_read on public.questions for select to authenticated using (private.is_group_member(group_id));
create policy answers_read on public.answers for select to authenticated using
  (exists(select 1 from public.questions q where q.id=question_id and private.is_group_member(q.group_id)));
create policy question_votes_read on public.question_votes for select to authenticated using
  (exists(select 1 from public.questions q where q.id=question_id and private.is_group_member(q.group_id)));
create policy answer_votes_read on public.answer_votes for select to authenticated using
  (exists(select 1 from public.answers a join public.questions q on q.id=a.question_id
    where a.id=answer_id and private.is_group_member(q.group_id)));
create policy tags_read on public.tags for select to authenticated using (private.is_group_member(group_id));
create policy question_tags_read on public.question_tags for select to authenticated using
  (exists(select 1 from public.questions q where q.id=question_id and private.is_group_member(q.group_id)));
revoke all on public.polls, public.poll_options, public.poll_votes, public.questions, public.answers,
  public.question_votes, public.answer_votes, public.tags, public.question_tags from anon, authenticated;
grant select on public.polls, public.poll_options, public.poll_votes, public.questions, public.answers,
  public.question_votes, public.answer_votes, public.tags, public.question_tags to authenticated;

-- All mutations go through this function so deadline checks, votes and event creation are atomic.
create function public.group_discussion_action(p_group_id uuid, p_action text, p_data jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid(); result uuid; target uuid; qid uuid; aid uuid; pid uuid;
  p public.polls%rowtype; q public.questions%rowtype; a public.answers%rowtype;
  selected_option public.poll_options%rowtype;
  opt jsonb; tag text; tag_id uuid; choice uuid; choices uuid[]; val integer;
  kind text; starts timestamptz; ends timestamptz; deadline timestamptz; top_count bigint; chosen_count bigint;
begin
  if actor is null or not private.is_group_member(p_group_id) then raise exception 'not_allowed'; end if;
  if p_action = 'poll_create' then
    kind := p_data->>'kind'; deadline := (p_data->>'closes_at')::timestamptz;
    if kind not in ('text','schedule') or deadline is null or not isfinite(deadline) or deadline <= now()
      or jsonb_typeof(p_data->'options') is distinct from 'array' then raise exception 'invalid_input'; end if;
    if jsonb_array_length(p_data->'options') not between 2 and 10 then raise exception 'invalid_input'; end if;
    insert into public.polls(group_id,author_id,question,kind,multiple,closes_at)
      values(p_group_id,actor,trim(p_data->>'question'),kind,coalesce((p_data->>'multiple')::boolean,false),deadline)
      returning id into pid;
    for opt in select value from jsonb_array_elements(p_data->'options') loop
      starts := null; ends := null;
      if kind='schedule' then
        starts := (opt->>'start')::timestamptz; ends := (opt->>'end')::timestamptz;
        if starts is null or ends is null then raise exception 'invalid_input'; end if;
      end if;
      insert into public.poll_options(poll_id,label,starts_at,ends_at,location)
        values(pid,trim(opt->>'label'),starts,ends,coalesce(opt->>'location',''));
    end loop;
    return pid;
  elsif p_action in ('poll_vote','poll_event') then
    pid := (p_data->>'id')::uuid;
    select * into p from public.polls where id=pid and group_id=p_group_id for update;
    if not found then raise exception 'not_allowed'; end if;
    if p_action='poll_vote' then
      if now() >= p.closes_at or jsonb_typeof(p_data->'options') is distinct from 'array' then raise exception 'poll_closed'; end if;
      select coalesce(array_agg(value::uuid), '{}'::uuid[]) into choices from jsonb_array_elements_text(p_data->'options');
      if cardinality(choices)>10 or (not p.multiple and cardinality(choices)>1)
        or cardinality(choices) <> (select count(distinct x) from unnest(choices) x)
        or exists(select 1 from unnest(choices) x where not exists(select 1 from public.poll_options o where o.id=x and o.poll_id=pid))
        then raise exception 'invalid_input'; end if;
      delete from public.poll_votes where poll_id=pid and user_id=actor;
      insert into public.poll_votes(poll_id,option_id,user_id) select pid,x,actor from unnest(choices) x;
      update public.polls set revision=revision+1 where id=pid;
      return pid;
    end if;
    if not (private.is_group_admin(p_group_id) or exists(select 1 from public.groups g
      where g.id=p_group_id and g.members_can_manage_events)) then raise exception 'not_allowed'; end if;
    if p.event_id is not null then return p.event_id; end if;
    if p.kind <> 'schedule' or now() < p.closes_at then raise exception 'invalid_input'; end if;
    choice := (p_data->>'option')::uuid;
    select * into selected_option from public.poll_options where id=choice and poll_id=pid;
    if not found then raise exception 'invalid_input'; end if;
    select max(n) into top_count from (select count(v.user_id) n from public.poll_options o
      left join public.poll_votes v on v.option_id=o.id and v.poll_id=pid where o.poll_id=pid group by o.id) counts;
    select count(*) into chosen_count from public.poll_votes where poll_id=pid and option_id=choice;
    if chosen_count=0 or chosen_count<>top_count then raise exception 'invalid_input'; end if;
    insert into public.group_events(group_id,creator_id,title,starts_at,ends_at,location)
      values(p_group_id,actor,left(p.question,120),selected_option.starts_at,selected_option.ends_at,selected_option.location)
      returning id into target;
    update public.polls set event_id=target,revision=revision+1 where id=pid;
    return target;
  end if;

  if p_action='question_create' then
    insert into public.questions(group_id,subject_id,author_id,title,body)
      select id,subject_id,actor,trim(p_data->>'title'),trim(p_data->>'body') from public.groups where id=p_group_id
      returning id into qid;
  else
    qid := (p_data->>'question')::uuid;
    select * into q from public.questions where id=qid and group_id=p_group_id for update;
    if not found then raise exception 'not_allowed'; end if;
  end if;
  if p_action in ('question_create','question_edit') then
    if p_action='question_edit' then
      if q.author_id<>actor and not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
      update public.questions set title=trim(p_data->>'title'),body=trim(p_data->>'body') where id=qid;
    end if;
    if jsonb_typeof(p_data->'tags') is distinct from 'array' or jsonb_array_length(p_data->'tags')>5 then raise exception 'invalid_input'; end if;
    delete from public.question_tags where question_id=qid;
    for tag in select distinct lower(trim(value)) from jsonb_array_elements_text(p_data->'tags') loop
      insert into public.tags(group_id,name) values(p_group_id,tag) on conflict(group_id,name) do update set name=excluded.name returning id into tag_id;
      insert into public.question_tags(question_id,tag_id) values(qid,tag_id);
    end loop;
    return qid;
  elsif p_action='question_delete' then
    if q.author_id<>actor and not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
    delete from public.questions where id=qid; return qid;
  elsif p_action='answer_create' then
    insert into public.answers(question_id,author_id,body) values(qid,actor,trim(p_data->>'body')) returning id into aid;
    return aid;
  elsif p_action in ('answer_edit','answer_delete','accept') then
    aid := (p_data->>'answer')::uuid;
    select * into a from public.answers where id=aid and question_id=qid;
    if not found then raise exception 'not_allowed'; end if;
    if p_action='accept' then
      if q.author_id<>actor then raise exception 'not_allowed'; end if;
      update public.questions set accepted_answer_id=case when accepted_answer_id=aid then null else aid end where id=qid;
    else
      if a.author_id<>actor and not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
      if p_action='answer_edit' then update public.answers set body=trim(p_data->>'body') where id=aid;
      else
        update public.questions set accepted_answer_id=null where id=qid and accepted_answer_id=aid;
        delete from public.answers where id=aid;
      end if;
    end if;
    return aid;
  elsif p_action in ('question_vote','answer_vote') then
    val := (p_data->>'value')::integer;
    if val is null or val not in (-1,0,1) then raise exception 'invalid_input'; end if;
    if p_action='question_vote' then
      delete from public.question_votes where question_id=qid and user_id=actor;
      if val<>0 then insert into public.question_votes values(qid,actor,val); end if;
    else
      aid := (p_data->>'answer')::uuid;
      if not exists(select 1 from public.answers where id=aid and question_id=qid) then raise exception 'not_allowed'; end if;
      delete from public.answer_votes where answer_id=aid and user_id=actor;
      if val<>0 then insert into public.answer_votes values(aid,actor,val); end if;
    end if;
    return qid;
  end if;
  raise exception 'invalid_input';
end; $$;
revoke all on function public.group_discussion_action(uuid,text,jsonb) from public, anon;
grant execute on function public.group_discussion_action(uuid,text,jsonb) to authenticated;

-- Poll revisions notify subscribed group members after votes and event conversion.
alter publication supabase_realtime add table public.polls;
