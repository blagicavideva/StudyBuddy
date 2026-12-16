create or replace function public.deactivate_tutor_profile() returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated';end if;
 update public.tutor_profiles set is_active=false where user_id=auth.uid();
 delete from public.tutor_subjects where tutor_id=auth.uid();
end; $$;
revoke all on function public.deactivate_tutor_profile() from public,anon;
grant execute on function public.deactivate_tutor_profile() to authenticated;
