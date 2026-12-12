create unique index program_subjects_catalog_key
 on public.program_subjects(program_id,subject_id,academic_year,study_year,semester,kind,(coalesce(track_code,'')));

alter table public.tutor_profiles
 add constraint active_tutor_bio_present check(not is_active or char_length(trim(bio))>=10),
 add constraint active_tutor_experience_present check(not is_active or char_length(trim(experience))>=3),
 add constraint active_tutor_availability_present check(not is_active or char_length(trim(availability))>=2);

drop function public.discover_tutors(uuid,uuid,integer,text);
create function public.discover_tutors(
 p_faculty_id uuid default null,
 p_program_id uuid default null,
 p_subject_id uuid default null,
 p_study_year integer default null,
 p_meeting_mode text default null
) returns table(
 tutor_id uuid,display_name text,program_id uuid,program_name_sl text,program_name_en text,
 bio text,experience text,availability text,meeting_mode text,subject_id uuid,
 subject_name_sl text,subject_name_en text,study_year integer,semester text,kind text,
 track_code text,program_subject_id uuid
)
language sql stable security definer set search_path='' as $$
 select tp.user_id,pr.display_name,tp.program_id,pg.name_sl,pg.name_en,tp.bio,tp.experience,
  tp.availability,tp.meeting_mode,s.id,s.name_sl,s.name_en,ps.study_year,ps.semester,
  ps.kind,ps.track_code,ps.id
 from public.tutor_profiles tp
 join public.profiles pr on pr.id=tp.user_id
 join public.programs pg on pg.id=tp.program_id
 join public.faculties f on f.id=pg.faculty_id
 join public.tutor_subjects ts on ts.tutor_id=tp.user_id
 join public.program_subjects ps on ps.id=ts.program_subject_id
 join public.subjects s on s.id=ps.subject_id
 where tp.is_active
  and (p_faculty_id is null or f.id=p_faculty_id)
  and (p_program_id is null or tp.program_id=p_program_id)
  and (p_subject_id is null or s.id=p_subject_id)
  and (p_study_year is null or ps.study_year=p_study_year)
  and (p_meeting_mode is null or p_meeting_mode='either' or tp.meeting_mode=p_meeting_mode or tp.meeting_mode='either')
 order by pr.display_name,ps.study_year,s.name_sl;
$$;
revoke all on function public.discover_tutors(uuid,uuid,uuid,integer,text) from public,anon;
grant execute on function public.discover_tutors(uuid,uuid,uuid,integer,text) to authenticated;
