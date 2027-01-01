-- Completion is the only direct task mutation exposed to members.
drop policy group_tasks_update on public.group_tasks;
revoke update on public.group_tasks from authenticated;
revoke insert on public.group_tasks from authenticated;
grant insert(group_id,title,description,due_at) on public.group_tasks to authenticated;

create or replace function public.set_group_task_completion(p_task_id uuid,p_completed boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or p_completed is null then raise exception 'not_allowed'; end if;
  update public.group_tasks set completed_at=case when p_completed then now() else null end,
    completed_by=case when p_completed then auth.uid() else null end
    where id=p_task_id and private.is_group_member(group_id);
  if not found then raise exception 'not_allowed'; end if;
end; $$;
revoke all on function public.set_group_task_completion(uuid,boolean) from public,anon;
grant execute on function public.set_group_task_completion(uuid,boolean) to authenticated;

-- Only the validated submission RPC may create tutoring requests.
drop policy tutoring_request_create on public.tutoring_requests;
revoke insert on public.tutoring_requests from authenticated,anon;

-- Notifications are generated from the actual inserted row. Clients cannot
-- impersonate an event or choose the recipients, text or link.
create function private.notify_group_insert() returns trigger
language plpgsql security definer set search_path='' as $$
declare actor uuid; kind_value text; title_value text; body_value text;
begin
  if tg_table_name='group_events' then
    actor:=new.creator_id; kind_value:='event'; title_value:=new.title; body_value:=new.location;
  elsif tg_table_name='group_messages' then
    actor:=new.author_id; kind_value:='message'; title_value:='Novo sporočilo'; body_value:=new.content;
  elsif tg_table_name='group_tasks' then
    actor:=new.creator_id; kind_value:='task'; title_value:=new.title; body_value:=new.description;
  else raise exception 'invalid_trigger'; end if;
  insert into public.user_notifications(user_id,group_id,kind,title,body,href)
    select m.user_id,new.group_id,kind_value,left(title_value,160),left(coalesce(body_value,''),500),
      '/groups/'||new.group_id::text
    from public.group_members m where m.group_id=new.group_id and m.user_id<>actor;
  return new;
end; $$;
revoke all on function private.notify_group_insert() from public,anon,authenticated;
create trigger notify_group_event after insert on public.group_events
  for each row execute function private.notify_group_insert();
create trigger notify_group_message after insert on public.group_messages
  for each row execute function private.notify_group_insert();
create trigger notify_group_task after insert on public.group_tasks
  for each row execute function private.notify_group_insert();
revoke all on function public.notify_group(uuid,text,text,text,text,uuid) from public,anon,authenticated;
revoke update on public.user_notifications from authenticated;
grant update(read_at) on public.user_notifications to authenticated;
drop function public.notify_group(uuid,text,text,text,text,uuid);
