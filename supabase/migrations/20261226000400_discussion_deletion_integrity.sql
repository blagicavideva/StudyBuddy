-- Account deletion can cascade to an accepted answer or a converted event.
alter table public.questions drop constraint accepted_answer_same_question;
alter table public.questions add constraint accepted_answer_same_question
  foreign key (id, accepted_answer_id) references public.answers(question_id, id)
  on delete set null (accepted_answer_id) deferrable initially deferred;

alter table public.polls add column converted_at timestamptz;
update public.polls set converted_at = created_at where event_id is not null;
alter table public.polls drop constraint polls_event_id_fkey;
alter table public.polls add constraint polls_event_id_fkey foreign key (event_id)
  references public.group_events(id) on delete set null;

-- Keep the conversion marker even if the resulting event is later deleted.
create function private.mark_poll_conversion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.event_id is not null and new.event_id is distinct from old.event_id then
    if old.converted_at is not null then raise exception 'already_converted'; end if;
    new.converted_at := now();
  end if;
  return new;
end; $$;
create trigger mark_poll_conversion before update of event_id on public.polls
  for each row execute function private.mark_poll_conversion();
