-- Convert legacy public groups without changing membership or their content.
update public.groups set visibility='private' where visibility<>'private';
alter table public.groups alter column visibility set default 'private';
alter table public.groups drop constraint if exists groups_visibility_check;
alter table public.groups add constraint groups_visibility_private_only check(visibility='private');

create or replace function public.create_study_group(
 p_name text,
 p_subject_id uuid,
 p_description text default '',
 p_visibility text default 'private',
 p_meeting_mode text default 'either',
 p_study_style text default 'either'
) returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 if auth.uid() is null then raise exception 'not_allowed'; end if;
 insert into public.groups(owner_id,subject_id,name,description,visibility,meeting_mode,study_style)
 values(auth.uid(),p_subject_id,p_name,p_description,'private',p_meeting_mode,p_study_style)
 returning id into result;
 insert into public.group_members(group_id,user_id,role) values(result,auth.uid(),'owner');
 return result;
end; $$;

create or replace function public.discover_groups(
 p_query text default '',p_subject_id uuid default null,p_group_id uuid default null
) returns table(
 id uuid,name text,description text,subject_id uuid,subject_sl text,subject_en text,
 visibility text,my_role text,member_count bigint
)
language sql stable security definer set search_path='' as $$
 select g.id,g.name,g.description,g.subject_id,s.name_sl,s.name_en,g.visibility,me.role,
  (select count(*) from public.group_members gm where gm.group_id=g.id)
 from public.groups g
 join public.subjects s on s.id=g.subject_id
 join public.group_members me on me.group_id=g.id and me.user_id=auth.uid()
 where auth.uid() is not null
  and (p_subject_id is null or g.subject_id=p_subject_id)
  and (p_group_id is null or g.id=p_group_id)
  and (g.name ilike '%'||left(coalesce(p_query,''),100)||'%'
    or s.name_sl ilike '%'||left(coalesce(p_query,''),100)||'%'
    or s.name_en ilike '%'||left(coalesce(p_query,''),100)||'%')
 order by g.created_at desc limit 100;
$$;

create or replace function public.join_study_group(p_group_id uuid default null,p_code text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; invitation public.group_invites; inserted integer;
begin
 if auth.uid() is null then raise exception 'not_allowed'; end if;
 if p_code is null or trim(p_code) !~ '^[A-Fa-f0-9]{24}$' then raise exception 'invalid_invite'; end if;
 select * into invitation from public.group_invites
 where code_hash=encode(sha256(convert_to(upper(trim(p_code)),'UTF8')),'hex') for update;
 if not found or invitation.revoked or invitation.expires_at<=now() or invitation.uses>=invitation.max_uses then
  raise exception 'invalid_invite';
 end if;
 target:=invitation.group_id;
 if p_group_id is not null and p_group_id<>target then raise exception 'invalid_invite'; end if;
 insert into public.group_members(group_id,user_id) values(target,auth.uid()) on conflict do nothing;
 get diagnostics inserted=row_count;
 if inserted=1 then update public.group_invites set uses=uses+1 where id=invitation.id; end if;
 return target;
end; $$;

drop function public.create_group_invite(uuid);
create function public.create_group_invite(p_group_id uuid)
returns table(invite_id uuid,code text,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare raw_code text:=upper(left(replace(gen_random_uuid()::text,'-',''),24));
 expiry timestamptz:=now()+interval '7 days'; created_id uuid;
begin
 if not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
 insert into public.group_invites(group_id,code_hash,expires_at)
 values(p_group_id,encode(sha256(convert_to(raw_code,'UTF8')),'hex'),expiry)
 returning id into created_id;
 return query select created_id,raw_code,expiry;
end; $$;

create function public.revoke_group_invite(p_invite_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare target_group uuid;
begin
 if auth.uid() is null then raise exception 'not_allowed'; end if;
 select group_id into target_group from public.group_invites where id=p_invite_id for update;
 if target_group is null or not private.is_group_admin(target_group) then raise exception 'not_allowed'; end if;
 update public.group_invites set revoked=true where id=p_invite_id;
end; $$;

create or replace function public.update_study_group(
 p_group_id uuid,p_name text,p_description text,p_visibility text,
 p_members_can_manage_events boolean,p_meeting_mode text,p_study_style text
) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_group_admin(p_group_id) then raise exception 'not_allowed'; end if;
 update public.groups set name=p_name,description=p_description,visibility='private',
  members_can_manage_events=p_members_can_manage_events,meeting_mode=p_meeting_mode,
  study_style=p_study_style where id=p_group_id;
end; $$;

revoke all on function public.create_study_group(text,uuid,text,text,text,text),
 public.discover_groups(text,uuid,uuid),public.join_study_group(uuid,text),
 public.create_group_invite(uuid),public.revoke_group_invite(uuid),
 public.update_study_group(uuid,text,text,text,boolean,text,text) from public,anon;
grant execute on function public.create_study_group(text,uuid,text,text,text,text),
 public.discover_groups(text,uuid,uuid),public.join_study_group(uuid,text),
 public.create_group_invite(uuid),public.revoke_group_invite(uuid),
 public.update_study_group(uuid,text,text,text,boolean,text,text) to authenticated;
