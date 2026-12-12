drop policy member_insert on public.materials;
create policy member_insert on public.materials for insert to authenticated
with check(author_id=(select auth.uid()) and private.is_group_member(group_id)
  and exists(select 1 from public.groups g where g.id=materials.group_id and g.subject_id=materials.subject_id));
alter table public.materials add constraint material_mime_matches_kind
check(kind not in ('pdf','image') or (kind='pdf' and mime_type='application/pdf') or (kind='image' and mime_type in ('image/png','image/jpeg','image/webp')));
create index personal_notes_user_updated on public.personal_notes(user_id,updated_at desc);
create index group_invites_group on public.group_invites(group_id);

create or replace function public.join_study_group(p_group_id uuid default null,p_code text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid; invitation public.group_invites; inserted integer;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  if p_code is not null then
    if trim(p_code) !~ '^[A-Fa-f0-9]{24}$' then raise exception 'invalid_invite'; end if;
    select * into invitation from public.group_invites where code_hash=encode(sha256(convert_to(upper(trim(p_code)),'UTF8')),'hex') for update;
    if not found or invitation.revoked or invitation.expires_at<=now() or invitation.uses>=invitation.max_uses then raise exception 'invalid_invite'; end if;
    target:=invitation.group_id;
    if p_group_id is not null and p_group_id<>target then raise exception 'invalid_invite'; end if;
  else
    select id into target from public.groups where id=p_group_id and visibility='public';
    if target is null then raise exception 'invalid_invite'; end if;
  end if;
  insert into public.group_members(group_id,user_id) values(target,auth.uid()) on conflict do nothing;
  get diagnostics inserted=row_count;
  if inserted=1 and p_code is not null then update public.group_invites set uses=uses+1 where id=invitation.id; end if;
  return target;
end; $$;
