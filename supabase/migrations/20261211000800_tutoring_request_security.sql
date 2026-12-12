-- Validate the selected active tutor through RLS-protected rows while keeping
-- the only inserted student identity bound to the caller's verified session.
create or replace function public.submit_tutoring_request(
 p_tutor_id uuid,
 p_program_subject_id uuid,
 p_proposed_at timestamptz,
 p_message text
) returns uuid
language plpgsql security definer set search_path='' as $$
declare request_id uuid;
begin
 if auth.uid() is null then raise exception 'not_authenticated'; end if;
 if p_tutor_id is null or p_tutor_id=auth.uid()
   or p_program_subject_id is null
   or p_proposed_at is null or p_proposed_at<now()
   or p_message is null or char_length(trim(p_message)) not between 5 and 1500 then
  raise exception 'invalid_input';
 end if;
 if not exists(
  select 1 from public.tutor_profiles tp
  join public.tutor_subjects ts on ts.tutor_id=tp.user_id
  where tp.user_id=p_tutor_id and tp.is_active
    and ts.program_subject_id=p_program_subject_id
 ) then raise exception 'not_allowed'; end if;
 insert into public.tutoring_requests(student_id,tutor_id,program_subject_id,proposed_at,message)
 values(auth.uid(),p_tutor_id,p_program_subject_id,p_proposed_at,trim(p_message))
 returning id into request_id;
 return request_id;
end; $$;
revoke all on function public.submit_tutoring_request(uuid,uuid,timestamptz,text) from public,anon;
grant execute on function public.submit_tutoring_request(uuid,uuid,timestamptz,text) to authenticated;
