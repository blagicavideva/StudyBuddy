create table public.study_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  topic text not null check (char_length(trim(topic)) between 3 and 160),
  starts_at timestamptz not null check (isfinite(starts_at)),
  ends_at timestamptz not null check (isfinite(ends_at)),
  meeting_mode text not null check (meeting_mode in ('in_person','remote','either')),
  study_style text not null check (study_style in ('quiet','discussion','either')),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '12 hours')
);
create index study_requests_match on public.study_requests(subject_id, starts_at) where status='open';
create index study_requests_owner on public.study_requests(user_id, created_at desc);
create table public.study_invitations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.study_requests(id) on delete cascade,
  source_request_id uuid not null references public.study_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  topic text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled')),
  group_id uuid references public.groups(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(request_id,sender_id),
  check (sender_id <> recipient_id and request_id <> source_request_id)
);
create index study_invitations_recipient on public.study_invitations(recipient_id,created_at desc);
create index study_invitations_sender on public.study_invitations(sender_id,created_at desc);
alter table public.study_requests enable row level security;
alter table public.study_invitations enable row level security;
create policy own_study_requests on public.study_requests for select to authenticated
  using (user_id=(select auth.uid()));
create policy own_study_invitations on public.study_invitations for select to authenticated
  using (sender_id=(select auth.uid()) or recipient_id=(select auth.uid()));
revoke all on public.study_requests, public.study_invitations from anon, authenticated;
grant select on public.study_requests, public.study_invitations to authenticated;

create function public.save_study_request(
  p_id uuid, p_subject uuid, p_topic text, p_start timestamptz, p_end timestamptz,
  p_meeting text, p_style text
) returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); result uuid;
begin
  if actor is null then raise exception 'not_allowed'; end if;
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end)
    or p_start <= now() or p_end <= p_start or p_end > p_start + interval '12 hours'
    or p_topic is null or char_length(trim(p_topic)) not between 3 and 160
    or p_meeting is null or p_meeting not in ('in_person','remote','either')
    or p_style is null or p_style not in ('quiet','discussion','either')
    or not exists(select 1 from public.user_subjects where user_id=actor and subject_id=p_subject)
    then raise exception 'invalid_input'; end if;
  if p_id is null then
    insert into public.study_requests(user_id,subject_id,topic,starts_at,ends_at,meeting_mode,study_style)
      values(actor,p_subject,trim(p_topic),p_start,p_end,p_meeting,p_style) returning id into result;
  else
    perform 1 from public.study_requests where id=p_id and user_id=actor and status='open' for update;
    if not found then raise exception 'not_allowed'; end if;
    update public.study_requests set subject_id=p_subject,topic=trim(p_topic),starts_at=p_start,ends_at=p_end,
      meeting_mode=p_meeting,study_style=p_style where id=p_id returning id into result;
    update public.study_invitations set status='cancelled'
      where status='pending' and (request_id=p_id or source_request_id=p_id);
  end if;
  return result;
end; $$;
create function public.close_study_request(p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  update public.study_requests set status='closed' where id=p_id and user_id=auth.uid() and status='open';
  if not found then raise exception 'not_allowed'; end if;
  update public.study_invitations set status='cancelled'
    where status='pending' and (request_id=p_id or source_request_id=p_id);
end; $$;

-- Same subject and a future overlapping interval are required. Scores are stable:
-- 50 subject + up to 30 overlap + 10/5 meeting + 10/5/0 study style.
create function public.discover_study_partners(p_source uuid)
returns table(
  request_id uuid, display_name text, topic text, starts_at timestamptz, ends_at timestamptz,
  meeting_mode text, study_style text, overlap_seconds integer, score integer, invitation_status text
) language sql stable security definer set search_path='' as $$
  select r.id, pr.display_name, r.topic, r.starts_at, r.ends_at, r.meeting_mode, r.study_style,
    floor(extract(epoch from (least(r.ends_at,s.ends_at)-greatest(r.starts_at,s.starts_at))))::integer,
    (50 + floor(30 * extract(epoch from (least(r.ends_at,s.ends_at)-greatest(r.starts_at,s.starts_at))) /
      least(extract(epoch from (r.ends_at-r.starts_at)),extract(epoch from (s.ends_at-s.starts_at))))::integer
      + case when r.meeting_mode=s.meeting_mode then 10 else 5 end
      + case when r.study_style=s.study_style then 10 when 'either' in (r.study_style,s.study_style) then 5 else 0 end),
    i.status
  from public.study_requests s join public.study_requests r on r.subject_id=s.subject_id
  join public.profiles pr on pr.id=r.user_id
  left join public.study_invitations i on i.request_id=r.id and i.sender_id=auth.uid()
  where s.id=p_source and s.user_id=auth.uid() and s.status='open' and s.starts_at>now()
    and r.user_id<>auth.uid() and r.status='open' and r.starts_at>now()
    and greatest(r.starts_at,s.starts_at)<least(r.ends_at,s.ends_at)
    and (r.meeting_mode=s.meeting_mode or 'either' in (r.meeting_mode,s.meeting_mode))
  order by 9 desc, 8 desc, r.id;
$$;

create function public.send_study_invitation(p_source uuid,p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid(); s public.study_requests%rowtype; r public.study_requests%rowtype; result uuid;
begin
  if actor is null or p_source=p_request then raise exception 'not_allowed'; end if;
  perform 1 from public.study_requests where id in (p_source,p_request) order by id for update;
  select * into s from public.study_requests where id=p_source and user_id=actor;
  if not found then raise exception 'not_allowed'; end if;
  select * into r from public.study_requests where id=p_request and user_id<>actor;
  if not found or s.status<>'open' or r.status<>'open' or s.starts_at<=now() or r.starts_at<=now()
    or s.subject_id<>r.subject_id or greatest(s.starts_at,r.starts_at)>=least(s.ends_at,r.ends_at)
    or (s.meeting_mode<>r.meeting_mode and 'either' not in (s.meeting_mode,r.meeting_mode))
    then raise exception 'not_allowed'; end if;
  insert into public.study_invitations(request_id,source_request_id,sender_id,recipient_id,subject_id,topic,starts_at,ends_at)
    values(r.id,s.id,actor,r.user_id,r.subject_id,r.topic,greatest(s.starts_at,r.starts_at),least(s.ends_at,r.ends_at))
    on conflict(request_id,sender_id) do nothing returning id into result;
  if result is null then raise exception 'already_invited'; end if;
  return result;
end; $$;

create function public.respond_study_invitation(p_id uuid,p_accept boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare i public.study_invitations%rowtype; s public.study_requests%rowtype; r public.study_requests%rowtype;
  gid uuid; subject_name text; mode text; style text;
begin
  if auth.uid() is null or p_accept is null then raise exception 'not_allowed'; end if;
  select * into i from public.study_invitations where id=p_id and recipient_id=auth.uid();
  if not found then raise exception 'not_allowed'; end if;
  -- Lock requests before the invitation, in the same order as sending and editing.
  perform 1 from public.study_requests where id in (i.source_request_id,i.request_id) order by id for update;
  select * into i from public.study_invitations where id=p_id for update;
  if i.status='accepted' and p_accept then return i.group_id; end if;
  if i.status<>'pending' then raise exception 'not_allowed'; end if;
  if not p_accept then update public.study_invitations set status='rejected' where id=p_id; return null; end if;
  select * into s from public.study_requests where id=i.source_request_id;
  select * into r from public.study_requests where id=i.request_id;
  if s.status<>'open' or r.status<>'open' or s.starts_at<=now() or r.starts_at<=now()
    or s.subject_id<>r.subject_id or greatest(s.starts_at,r.starts_at)>=least(s.ends_at,r.ends_at)
    or (s.meeting_mode<>r.meeting_mode and 'either' not in (s.meeting_mode,r.meeting_mode))
    then raise exception 'not_allowed'; end if;
  select name_sl into subject_name from public.subjects where id=r.subject_id;
  mode := case when r.meeting_mode='either' then s.meeting_mode else r.meeting_mode end;
  style := case when r.study_style=s.study_style then r.study_style else 'either' end;
  insert into public.groups(owner_id,subject_id,name,description,visibility,meeting_mode,study_style)
    values(i.recipient_id,r.subject_id,left('Učenje – '||subject_name,80),'','private',mode,style) returning id into gid;
  insert into public.group_members(group_id,user_id,role)
    values(gid,i.recipient_id,'owner'),(gid,i.sender_id,'member');
  insert into public.group_events(group_id,creator_id,title,starts_at,ends_at)
    values(gid,i.recipient_id,left('Učenje – '||subject_name,120),greatest(s.starts_at,r.starts_at),least(s.ends_at,r.ends_at));
  update public.study_invitations set status='accepted',group_id=gid where id=p_id;
  return gid;
end; $$;

create function public.my_study_invitations()
returns table(id uuid, direction text, status text, other_name text, subject_sl text, subject_en text,
  topic text, starts_at timestamptz, ends_at timestamptz, group_id uuid)
language sql stable security definer set search_path='' as $$
  select i.id,case when i.recipient_id=auth.uid() then 'incoming' else 'outgoing' end,i.status,
    p.display_name,sub.name_sl,sub.name_en,i.topic,i.starts_at,i.ends_at,i.group_id
  from public.study_invitations i
  join public.profiles p on p.id=case when i.recipient_id=auth.uid() then i.sender_id else i.recipient_id end
  join public.subjects sub on sub.id=i.subject_id
  where auth.uid() in (i.sender_id,i.recipient_id)
  order by i.created_at desc;
$$;
revoke all on function public.save_study_request(uuid,uuid,text,timestamptz,timestamptz,text,text),
  public.close_study_request(uuid),public.discover_study_partners(uuid),public.send_study_invitation(uuid,uuid),
  public.respond_study_invitation(uuid,boolean),public.my_study_invitations() from public,anon;
grant execute on function public.save_study_request(uuid,uuid,text,timestamptz,timestamptz,text,text),
  public.close_study_request(uuid),public.discover_study_partners(uuid),public.send_study_invitation(uuid,uuid),
  public.respond_study_invitation(uuid,boolean),public.my_study_invitations() to authenticated;
