-- Explicit Data API permissions also support projects with automatic exposure disabled.
-- RLS remains enabled on every application table.
revoke all on
 public.universities, public.faculties, public.programs, public.subjects, public.program_subjects,
 public.profiles, public.user_subjects, public.study_preferences,
 public.groups, public.group_members, public.group_invites, public.materials,
 public.saved_materials, public.personal_notes, public.group_events, public.group_messages,
 public.group_tasks, public.user_notifications, public.tutor_profiles, public.tutor_subjects,
 public.tutoring_requests, public.catalog_suggestions, public.pomodoro_settings,
 public.pomodoro_sessions, public.personal_calendar_events, public.polls, public.poll_options,
 public.poll_votes, public.questions, public.answers, public.question_votes, public.answer_votes,
 public.tags, public.question_tags, public.study_requests, public.study_invitations
 from anon, authenticated;

grant select on public.universities, public.faculties, public.programs, public.subjects,
 public.program_subjects to anon, authenticated;
grant select on public.profiles, public.groups, public.group_members, public.group_invites,
 public.materials, public.group_events, public.group_messages, public.group_tasks,
 public.user_notifications, public.tutor_profiles, public.tutor_subjects, public.tutoring_requests,
 public.catalog_suggestions, public.pomodoro_sessions, public.polls, public.poll_options,
 public.poll_votes, public.questions, public.answers, public.question_votes, public.answer_votes,
 public.tags, public.question_tags, public.study_requests, public.study_invitations to authenticated;

-- These invoker RPCs update the caller's own profile, preferences and tutor settings.
grant update(display_name,faculty_id,program_id,study_year,study_track,locale,timezone,avatar_path)
 on public.profiles to authenticated;
grant select,insert,update,delete on public.user_subjects, public.study_preferences,
 public.saved_materials, public.personal_notes, public.personal_calendar_events to authenticated;
grant select,insert,update on public.tutor_profiles to authenticated;
grant select,insert,delete on public.tutor_subjects to authenticated;
grant insert on public.catalog_suggestions to authenticated;
grant insert,delete on public.materials to authenticated;
grant update(title,content,resource_url,topic,study_year) on public.materials to authenticated;
grant insert,update,delete on public.group_events to authenticated;
grant insert,delete on public.group_messages, public.group_tasks to authenticated;
-- Tasks can only be completed through the validated RPC.
revoke insert on public.group_tasks from authenticated;
grant insert(group_id,title,description,due_at) on public.group_tasks to authenticated;
grant update(read_at) on public.user_notifications to authenticated;
grant select,insert,update on public.pomodoro_settings to authenticated;

-- Server-side service role is trusted and bypasses RLS.
grant all on public.universities, public.faculties, public.programs, public.subjects,
 public.program_subjects, public.profiles, public.user_subjects, public.study_preferences,
 public.groups, public.group_members, public.group_invites, public.materials, public.saved_materials,
 public.personal_notes, public.group_events, public.group_messages, public.group_tasks,
 public.user_notifications, public.tutor_profiles, public.tutor_subjects, public.tutoring_requests,
 public.catalog_suggestions, public.pomodoro_settings, public.pomodoro_sessions,
 public.personal_calendar_events, public.polls, public.poll_options, public.poll_votes,
 public.questions, public.answers, public.question_votes, public.answer_votes, public.tags,
 public.question_tags, public.study_requests, public.study_invitations to service_role;
