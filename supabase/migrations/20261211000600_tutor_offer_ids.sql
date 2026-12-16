create or replace function public.update_student_profile_v2(p_display_name text,p_faculty_id uuid default null,p_program_id uuid default null,p_study_year integer default null,p_study_track text default null,p_subjects jsonb default '[]',p_meeting_mode text default 'either',p_study_style text default 'either') returns void
language plpgsql security invoker set search_path='' as $$
declare item jsonb; sid uuid; purpose_value text;
begin
 if auth.uid() is null then raise exception 'not_authenticated'; end if;
 if p_program_id is not null and not exists(select 1 from public.programs where id=p_program_id and faculty_id=p_faculty_id) then raise exception 'invalid_program'; end if;
 if p_study_track is not null and p_program_id is distinct from '20000000-0000-4000-8000-000000000001'::uuid then raise exception 'invalid_track'; end if;
 update public.profiles set display_name=p_display_name,faculty_id=p_faculty_id,program_id=p_program_id,study_year=p_study_year,study_track=p_study_track where id=auth.uid();
 delete from public.user_subjects where user_id=auth.uid();
 for item in select value from jsonb_array_elements(coalesce(p_subjects,'[]'::jsonb)) loop
  sid:=(item->>'id')::uuid;purpose_value:=item->>'purpose';
  if purpose_value not in ('studying','repeating','help') or not exists(select 1 from public.program_subjects ps where ps.subject_id=sid and ps.program_id=p_program_id) then raise exception 'invalid_subject';end if;
  insert into public.user_subjects(user_id,subject_id,purpose) values(auth.uid(),sid,purpose_value) on conflict(user_id,subject_id) do update set purpose=excluded.purpose;
 end loop;
 insert into public.study_preferences(user_id,meeting_mode,study_style) values(auth.uid(),p_meeting_mode,p_study_style)
 on conflict(user_id) do update set meeting_mode=excluded.meeting_mode,study_style=excluded.study_style;
end; $$;

drop function public.discover_tutors(uuid,uuid,integer,text);
create function public.discover_tutors(p_program_id uuid default null,p_subject_id uuid default null,p_study_year integer default null,p_meeting_mode text default null)
returns table(tutor_id uuid,display_name text,program_id uuid,program_name_sl text,program_name_en text,bio text,experience text,availability text,meeting_mode text,subject_id uuid,subject_name_sl text,subject_name_en text,study_year integer,semester text,kind text,track_code text,program_subject_id uuid)
language sql stable security definer set search_path='' as $$
 select tp.user_id,pr.display_name,tp.program_id,pg.name_sl,pg.name_en,tp.bio,tp.experience,tp.availability,tp.meeting_mode,s.id,s.name_sl,s.name_en,ps.study_year,ps.semester,ps.kind,ps.track_code,ps.id
 from public.tutor_profiles tp join public.profiles pr on pr.id=tp.user_id join public.programs pg on pg.id=tp.program_id
 join public.tutor_subjects ts on ts.tutor_id=tp.user_id join public.program_subjects ps on ps.id=ts.program_subject_id join public.subjects s on s.id=ps.subject_id
 where tp.is_active and (p_program_id is null or tp.program_id=p_program_id) and (p_subject_id is null or s.id=p_subject_id)
 and (p_study_year is null or ps.study_year=p_study_year) and (p_meeting_mode is null or p_meeting_mode='either' or tp.meeting_mode=p_meeting_mode or tp.meeting_mode='either')
 order by pr.display_name,ps.study_year,s.name_sl;
$$;
revoke all on function public.discover_tutors(uuid,uuid,integer,text) from public,anon;
grant execute on function public.discover_tutors(uuid,uuid,integer,text) to authenticated;

create or replace function public.deactivate_tutor_profile() returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated';end if;
 update public.tutor_profiles set is_active=false where user_id=auth.uid();
 delete from public.tutor_subjects where tutor_id=auth.uid();
end; $$;
revoke all on function public.deactivate_tutor_profile() from public,anon;
grant execute on function public.deactivate_tutor_profile() to authenticated;
