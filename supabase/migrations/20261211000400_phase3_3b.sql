create table public.group_events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  creator_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null default '' check (char_length(location) <= 200),
  meeting_url text check (meeting_url is null or meeting_url ~ '^https?://'),
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index group_events_group_start on public.group_events(group_id, starts_at);
alter table public.group_events enable row level security;
create policy group_events_read on public.group_events for select to authenticated using (private.is_group_member(group_id));
create policy group_events_create on public.group_events for insert to authenticated with check (
 creator_id = (select auth.uid()) and private.is_group_member(group_id) and
 (private.is_group_admin(group_id) or exists(select 1 from public.groups g where g.id=group_id and g.members_can_manage_events))
);
create policy group_events_update on public.group_events for update to authenticated using (
 private.is_group_member(group_id) and (creator_id=(select auth.uid()) or private.is_group_admin(group_id))
) with check (
 private.is_group_member(group_id) and (creator_id=(select auth.uid()) or private.is_group_admin(group_id))
);
create policy group_events_delete on public.group_events for delete to authenticated using (
 private.is_group_member(group_id) and (creator_id=(select auth.uid()) or private.is_group_admin(group_id))
);

create table public.group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index group_messages_group_created on public.group_messages(group_id, created_at desc);
alter table public.group_messages enable row level security;
create policy group_messages_read on public.group_messages for select to authenticated using (private.is_group_member(group_id));
create policy group_messages_insert on public.group_messages for insert to authenticated with check (author_id=(select auth.uid()) and private.is_group_member(group_id));
create policy group_messages_delete on public.group_messages for delete to authenticated using (private.is_group_member(group_id) and (author_id=(select auth.uid()) or private.is_group_admin(group_id)));

create table public.group_tasks (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  creator_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  due_at timestamptz,
  completed_at timestamptz,
  completed_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index group_tasks_group_due on public.group_tasks(group_id, due_at nulls last, created_at desc);
alter table public.group_tasks enable row level security;
create policy group_tasks_read on public.group_tasks for select to authenticated using (private.is_group_member(group_id));
create policy group_tasks_create on public.group_tasks for insert to authenticated with check (creator_id=(select auth.uid()) and private.is_group_member(group_id));
create policy group_tasks_update on public.group_tasks for update to authenticated using (private.is_group_member(group_id)) with check (private.is_group_member(group_id));
create policy group_tasks_delete on public.group_tasks for delete to authenticated using (private.is_group_member(group_id) and (creator_id=(select auth.uid()) or private.is_group_admin(group_id)));

create table public.user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  group_id uuid references public.groups on delete cascade,
  kind text not null check (kind in ('event','message','task')),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 500),
  href text not null check (href like '/groups/%'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index user_notifications_unread on public.user_notifications(user_id, created_at desc) where read_at is null;
alter table public.user_notifications enable row level security;
create policy own_notifications on public.user_notifications for select to authenticated using (user_id=(select auth.uid()));
create policy own_notification_update on public.user_notifications for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

create function public.notify_group(p_group_id uuid,p_kind text,p_title text,p_body text,p_href text,p_actor uuid default auth.uid()) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_actor is distinct from auth.uid() or not private.is_group_member(p_group_id) then raise exception 'not_allowed'; end if;
  insert into public.user_notifications(user_id,group_id,kind,title,body,href)
  select gm.user_id,p_group_id,p_kind,left(p_title,160),left(p_body,500),p_href
  from public.group_members gm where gm.group_id=p_group_id and gm.user_id<>p_actor;
end; $$;
revoke all on function public.notify_group(uuid,text,text,text,text,uuid) from public,anon;
grant execute on function public.notify_group(uuid,text,text,text,text,uuid) to authenticated;

create function public.set_group_task_completion(p_task_id uuid,p_completed boolean) returns void
language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update public.group_tasks set completed_at=case when p_completed then now() else null end,
    completed_by=case when p_completed then auth.uid() else null end
  where id=p_task_id and private.is_group_member(group_id);
  if not found then raise exception 'not_allowed'; end if;
end; $$;
revoke all on function public.set_group_task_completion(uuid,boolean) from public,anon;
grant execute on function public.set_group_task_completion(uuid,boolean) to authenticated;
