create extension if not exists pgcrypto;

create table public.faculties (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_sl text not null,
  name_en text not null
);
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties on delete cascade,
  name_sl text not null,
  name_en text not null,
  unique(id, faculty_id)
);
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties on delete cascade,
  name_sl text not null,
  name_en text not null
);
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  avatar_path text,
  faculty_id uuid references public.faculties,
  program_id uuid,
  study_year integer check (study_year between 1 and 8),
  locale text not null default 'sl' check (locale in ('sl','en')),
  timezone text not null default 'Europe/Ljubljana',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (program_id, faculty_id) references public.programs(id, faculty_id),
  check (program_id is null or faculty_id is not null)
);
create table public.user_subjects (
  user_id uuid not null references public.profiles on delete cascade,
  subject_id uuid not null references public.subjects on delete cascade,
  primary key(user_id, subject_id)
);
create table public.study_preferences (
  user_id uuid primary key references public.profiles on delete cascade,
  meeting_mode text not null default 'either' check (meeting_mode in ('in_person','remote','either')),
  study_style text not null default 'either' check (study_style in ('quiet','discussion','either'))
);

create function public.handle_new_student() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name, locale)
  values(new.id, left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),'Student'),80),
    case when new.raw_user_meta_data->>'locale' = 'en' then 'en' else 'sl' end);
  insert into public.study_preferences(user_id) values(new.id);
  return new;
end; $$;
create trigger on_student_created after insert on auth.users
for each row execute function public.handle_new_student();
revoke all on function public.handle_new_student() from public, anon, authenticated;

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.touch_updated_at();

alter table public.faculties enable row level security;
alter table public.programs enable row level security;
alter table public.subjects enable row level security;
alter table public.profiles enable row level security;
alter table public.user_subjects enable row level security;
alter table public.study_preferences enable row level security;
create policy catalog_read on public.faculties for select to authenticated using (true);
create policy catalog_read on public.programs for select to authenticated using (true);
create policy catalog_read on public.subjects for select to authenticated using (true);
create policy profile_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profile_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check(id = (select auth.uid()));
create policy my_subjects on public.user_subjects for all to authenticated using(user_id = (select auth.uid())) with check(user_id = (select auth.uid()));
create policy my_preferences on public.study_preferences for all to authenticated using(user_id = (select auth.uid())) with check(user_id = (select auth.uid()));

create function public.update_student_profile(
  p_display_name text, p_faculty_id uuid, p_program_id uuid, p_study_year integer,
  p_subject_ids uuid[], p_meeting_mode text, p_study_style text
) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  update public.profiles set display_name = p_display_name, faculty_id = p_faculty_id,
    program_id = p_program_id, study_year = p_study_year where id = auth.uid();
  delete from public.user_subjects where user_id = auth.uid();
  insert into public.user_subjects(user_id,subject_id) select auth.uid(), x from unnest(p_subject_ids) x;
  insert into public.study_preferences(user_id,meeting_mode,study_style)
  values(auth.uid(),p_meeting_mode,p_study_style)
  on conflict(user_id) do update set meeting_mode=excluded.meeting_mode, study_style=excluded.study_style;
end; $$;
revoke all on function public.update_student_profile(text,uuid,uuid,integer,uuid[],text,text) from public, anon;
grant execute on function public.update_student_profile(text,uuid,uuid,integer,uuid[],text,text) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('avatars','avatars',false,10485760,array['image/png','image/jpeg','image/webp']);
create policy avatar_owner_read on storage.objects for select to authenticated
using(bucket_id='avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Uploads go through the validated server route. No direct client write policy.
