create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  subject_id uuid not null references public.subjects,
  name text not null check(char_length(trim(name)) between 3 and 80),
  description text not null default '' check(char_length(description)<=1000),
  visibility text not null default 'public' check(visibility in ('public','private')),
  members_can_manage_events boolean not null default false,
  meeting_mode text not null default 'either' check(meeting_mode in ('in_person','remote','either')),
  study_style text not null default 'either' check(study_style in ('quiet','discussion','either')),
  created_at timestamptz not null default now()
);
create table public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role text not null default 'member' check(role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
create index group_members_user on public.group_members(user_id);
create index groups_subject on public.groups(subject_id);
create table public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null default now()+interval '7 days',
  uses integer not null default 0,
  max_uses integer not null default 20 check(max_uses between 1 and 1000),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

create function private.is_group_member(p_group_id uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.group_members where group_id=p_group_id and user_id=(select auth.uid()));
$$;
create function private.is_group_admin(p_group_id uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.group_members where group_id=p_group_id and user_id=(select auth.uid()) and role in ('owner','admin'));
$$;
revoke all on function private.is_group_member(uuid), private.is_group_admin(uuid) from public, anon;
grant execute on function private.is_group_member(uuid), private.is_group_admin(uuid) to authenticated;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
create policy member_read on public.groups for select to authenticated using(private.is_group_member(id));
create policy member_read on public.group_members for select to authenticated using(private.is_group_member(group_id));
create policy admin_read on public.group_invites for select to authenticated using(private.is_group_admin(group_id));

create function public.create_study_group(p_name text,p_subject_id uuid,p_description text default '',p_visibility text default 'public',p_meeting_mode text default 'either',p_study_style text default 'either') returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  insert into public.groups(owner_id,subject_id,name,description,visibility,meeting_mode,study_style)
  values(auth.uid(),p_subject_id,p_name,p_description,p_visibility,p_meeting_mode,p_study_style) returning id into result;
  insert into public.group_members(group_id,user_id,role) values(result,auth.uid(),'owner');
  return result;
end; $$;

create function public.discover_groups(p_query text default '',p_subject_id uuid default null,p_group_id uuid default null)
returns table(id uuid,name text,description text,subject_id uuid,subject_sl text,subject_en text,visibility text,my_role text,member_count bigint)
language sql stable security definer set search_path='' as $$
  select g.id,g.name,g.description,g.subject_id,s.name_sl,s.name_en,g.visibility,me.role,
    (select count(*) from public.group_members gm where gm.group_id=g.id)
  from public.groups g join public.subjects s on s.id=g.subject_id
  left join public.group_members me on me.group_id=g.id and me.user_id=auth.uid()
  where auth.uid() is not null and (g.visibility='public' or me.user_id is not null)
  and (p_subject_id is null or g.subject_id=p_subject_id) and (p_group_id is null or g.id=p_group_id)
  and (g.name ilike '%'||left(p_query,100)||'%' or s.name_sl ilike '%'||left(p_query,100)||'%' or s.name_en ilike '%'||left(p_query,100)||'%')
  order by g.created_at desc limit 100;
$$;

create function public.join_study_group(p_group_id uuid default null,p_code text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid; invitation public.group_invites;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  if p_code is not null then
    select * into invitation from public.group_invites where code_hash=encode(sha256(convert_to(upper(trim(p_code)),'UTF8')),'hex') for update;
    if not found or invitation.revoked or invitation.expires_at<=now() or invitation.uses>=invitation.max_uses then raise exception 'invalid_invite'; end if;
    target:=invitation.group_id;
    if p_group_id is not null and p_group_id<>target then raise exception 'invalid_invite'; end if;
  else
    select id into target from public.groups where id=p_group_id and visibility='public';
    if target is null then raise exception 'invalid_invite'; end if;
  end if;
  if not exists(select 1 from public.group_members where group_id=target and user_id=auth.uid()) then
    insert into public.group_members(group_id,user_id) values(target,auth.uid());
    if p_code is not null then update public.group_invites set uses=uses+1 where id=invitation.id; end if;
  end if;
  return target;
end; $$;

create function public.create_group_invite(p_group_id uuid) returns table(code text,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare raw_code text:=upper(left(replace(gen_random_uuid()::text,'-',''),24)); expiry timestamptz:=now()+interval '7 days';
begin
  if not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
  insert into public.group_invites(group_id,code_hash,expires_at) values(p_group_id,encode(sha256(convert_to(raw_code,'UTF8')),'hex'),expiry);
  return query select raw_code,expiry;
end; $$;

create function public.group_member_cards(p_group_id uuid) returns table(user_id uuid,display_name text,role text,joined_at timestamptz)
language sql stable security definer set search_path='' as $$
  select m.user_id,p.display_name,m.role,m.joined_at from public.group_members m join public.profiles p on p.id=m.user_id
  where m.group_id=p_group_id and private.is_group_member(p_group_id) order by m.joined_at;
$$;

create function public.manage_group_member(p_group_id uuid,p_user_id uuid,p_action text) returns void
language plpgsql security definer set search_path='' as $$
declare actor_role text; target_role text;
begin
  perform 1 from public.groups where id=p_group_id for update;
  select role into actor_role from public.group_members where group_id=p_group_id and user_id=auth.uid();
  select role into target_role from public.group_members where group_id=p_group_id and user_id=p_user_id;
  if actor_role is null or actor_role not in ('owner','admin') or target_role is null or target_role='owner' or p_user_id=auth.uid() then raise exception 'not_allowed'; end if;
  if p_action='remove' then
    if actor_role<>'owner' and target_role<>'member' then raise exception 'not_allowed'; end if;
    delete from public.group_members where group_id=p_group_id and user_id=p_user_id;
  elsif p_action in ('admin','member') and actor_role='owner' then
    update public.group_members set role=p_action where group_id=p_group_id and user_id=p_user_id;
  else raise exception 'not_allowed'; end if;
end; $$;

create function public.transfer_group(p_group_id uuid,p_user_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.groups where id=p_group_id and owner_id=auth.uid() for update;
  if not found or p_user_id=auth.uid() or not exists(select 1 from public.group_members where group_id=p_group_id and user_id=p_user_id) then raise exception 'not_allowed'; end if;
  update public.group_members set role='admin' where group_id=p_group_id and user_id=auth.uid();
  update public.group_members set role='owner' where group_id=p_group_id and user_id=p_user_id;
  update public.groups set owner_id=p_user_id where id=p_group_id;
end; $$;

create function public.leave_study_group(p_group_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.groups where id=p_group_id for update;
  if exists(select 1 from public.group_members where group_id=p_group_id and user_id=auth.uid() and role='owner') then raise exception 'owner_transfer_required'; end if;
  delete from public.group_members where group_id=p_group_id and user_id=auth.uid();
end; $$;

create function public.update_study_group(p_group_id uuid,p_name text,p_description text,p_visibility text,p_members_can_manage_events boolean,p_meeting_mode text,p_study_style text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
  update public.groups set name=p_name,description=p_description,visibility=p_visibility,members_can_manage_events=p_members_can_manage_events,meeting_mode=p_meeting_mode,study_style=p_study_style where id=p_group_id;
end; $$;

-- All membership and role changes go through the checked, atomic functions.
revoke all on function public.create_study_group(text,uuid,text,text,text,text),public.discover_groups(text,uuid,uuid),public.join_study_group(uuid,text),public.create_group_invite(uuid),public.group_member_cards(uuid),public.manage_group_member(uuid,uuid,text),public.transfer_group(uuid,uuid),public.leave_study_group(uuid),public.update_study_group(uuid,text,text,text,boolean,text,text) from public, anon;
grant execute on function public.create_study_group(text,uuid,text,text,text,text),public.discover_groups(text,uuid,uuid),public.join_study_group(uuid,text),public.create_group_invite(uuid),public.group_member_cards(uuid),public.manage_group_member(uuid,uuid,text),public.transfer_group(uuid,uuid),public.leave_study_group(uuid),public.update_study_group(uuid,text,text,text,boolean,text,text) to authenticated;

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  subject_id uuid not null references public.subjects,
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check(char_length(trim(title)) between 3 and 120),
  kind text not null check(kind in ('note','pdf','image','link')),
  content text not null default '' check(char_length(content)<=60000),
  resource_url text check(resource_url is null or resource_url ~ '^https?://'),
  storage_path text unique,
  mime_type text,
  size_bytes integer check(size_bytes between 1 and 10485760),
  topic text not null default '' check(char_length(topic)<=100),
  study_year integer check(study_year between 1 and 8),
  created_at timestamptz not null default now(),
  check((kind in ('pdf','image') and storage_path is not null and mime_type in ('application/pdf','image/png','image/jpeg','image/webp') and size_bytes is not null) or (kind in ('note','link') and storage_path is null)),
  check(kind<>'link' or resource_url is not null),
  check(storage_path is null or (storage_path like group_id::text||'/'||id::text||'/%' and storage_path !~ '(^|/)\.\.(/|$)'))
);
create index materials_group_created on public.materials(group_id,created_at desc);
create table public.saved_materials (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  material_id uuid not null references public.materials on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,material_id)
);
create table public.personal_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  subject_id uuid references public.subjects,
  title text not null check(char_length(trim(title)) between 3 and 120),
  content text not null default '' check(char_length(content)<=60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger personal_notes_updated before update on public.personal_notes for each row execute function public.touch_updated_at();
alter table public.materials enable row level security;
alter table public.saved_materials enable row level security;
alter table public.personal_notes enable row level security;
create policy member_read on public.materials for select to authenticated using(private.is_group_member(group_id));
create policy member_insert on public.materials for insert to authenticated with check(author_id=(select auth.uid()) and private.is_group_member(group_id) and exists(select 1 from public.groups g where g.id=group_id and g.subject_id=subject_id));
create policy author_update on public.materials for update to authenticated using(author_id=(select auth.uid()) and private.is_group_member(group_id)) with check(author_id=(select auth.uid()) and private.is_group_member(group_id));
create policy author_or_admin_delete on public.materials for delete to authenticated using(private.is_group_member(group_id) and (author_id=(select auth.uid()) or private.is_group_admin(group_id)));
revoke update on public.materials from authenticated;
grant update(title,content,resource_url,topic,study_year) on public.materials to authenticated;
create policy own_saved on public.saved_materials for all to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.materials m where m.id=material_id)) with check(user_id=(select auth.uid()) and exists(select 1 from public.materials m where m.id=material_id));
create policy own_notes on public.personal_notes for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('materials','materials',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp']);
create policy group_files_read on storage.objects for select to authenticated using(bucket_id='materials' and exists(select 1 from public.materials m where m.storage_path=name and m.group_id::text=(storage.foldername(name))[1]));

-- Optional academic fields have explicit SQL defaults, matching typed RPC input.
create or replace function public.update_student_profile(
  p_display_name text, p_faculty_id uuid default null, p_program_id uuid default null, p_study_year integer default null,
  p_subject_ids uuid[] default '{}', p_meeting_mode text default 'either', p_study_style text default 'either'
) returns void language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update public.profiles set display_name=p_display_name,faculty_id=p_faculty_id,program_id=p_program_id,study_year=p_study_year where id=auth.uid();
  delete from public.user_subjects where user_id=auth.uid();
  insert into public.user_subjects(user_id,subject_id) select auth.uid(),x from unnest(p_subject_ids) x;
  insert into public.study_preferences(user_id,meeting_mode,study_style) values(auth.uid(),p_meeting_mode,p_study_style)
  on conflict(user_id) do update set meeting_mode=excluded.meeting_mode,study_style=excluded.study_style;
end; $$;
