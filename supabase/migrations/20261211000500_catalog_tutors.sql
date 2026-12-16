-- Required catalog rows must exist before the university backfill and subject links.
-- Supabase applies migrations before seed.sql, including on a fresh CI database.
insert into public.faculties(id,code,name_sl,name_en) values
('10000000-0000-4000-8000-000000000001','FERI','Fakulteta za elektrotehniko, računalništvo in informatiko','Faculty of Electrical Engineering and Computer Science'),
('10000000-0000-4000-8000-000000000002','FE','Fakulteta za elektrotehniko','Faculty of Electrical Engineering')
on conflict(id) do nothing;
insert into public.programs(id,faculty_id,name_sl,name_en) values
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Informatika in podatkovne tehnologije','Informatics and Data Technologies'),
('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Računalništvo in informacijske tehnologije','Computer Science and Information Technologies'),
('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','Elektrotehnika','Electrical Engineering')
on conflict(id) do nothing;
insert into public.subjects(id,faculty_id,name_sl,name_en) values
('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Programiranje','Programming'),
('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Podatkovne baze','Databases'),
('30000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','Razvoj vseprisotnih informacijskih rešitev','Ubiquitous Information Solutions'),
('30000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','Matematika','Mathematics'),
('30000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000002','Električna vezja','Electrical Circuits')
on conflict(id) do nothing;

create table public.universities (
 id uuid primary key default gen_random_uuid(), code text not null unique,
 name_sl text not null, name_en text not null, created_at timestamptz not null default now()
);
alter table public.faculties add column university_id uuid references public.universities on delete restrict;
insert into public.universities(code,name_sl,name_en) values('UM','Univerza v Mariboru','University of Maribor') on conflict(code) do nothing;
insert into public.universities(code,name_sl,name_en) values('UL','Univerza v Ljubljani','University of Ljubljana') on conflict(code) do nothing;
update public.faculties set university_id=(select id from public.universities where code='UM') where code='FERI';
update public.faculties set university_id=(select id from public.universities where code='UL') where code='FE';
alter table public.faculties alter column university_id set not null;
create unique index faculties_university_code on public.faculties(university_id,code);
alter table public.programs add column code text;
alter table public.programs add column level smallint check(level between 1 and 3);
create unique index programs_faculty_code on public.programs(faculty_id,code) where code is not null;
update public.programs set code='BU80',level=1,name_sl='Informatika in podatkovne tehnologije – univerzitetni program (IPT UN)',name_en='Informatics and Data Technologies – university programme (IPT UN)'
where id='20000000-0000-4000-8000-000000000001';
alter table public.subjects add column code text;
create unique index subjects_faculty_code on public.subjects(faculty_id,code) where code is not null;
update public.subjects set code='62U025' where id='30000000-0000-4000-8000-000000000003';

create table public.program_subjects (
 id uuid primary key default gen_random_uuid(), program_id uuid not null references public.programs on delete cascade,
 subject_id uuid not null references public.subjects on delete cascade,
 academic_year text not null check(academic_year ~ '^20[0-9]{2}/20[0-9]{2}$'),
 study_year smallint not null check(study_year between 1 and 8),
 semester text not null check(semester in ('winter','summer','annual')),
 kind text not null default 'required' check(kind in ('required','elective','track')),
 track_code text check(track_code in ('BU81','BU82')),
 source_url text not null check(source_url like 'https://%'),
 source_updated_at date not null,
 created_at timestamptz not null default now(),
 unique(program_id,subject_id,academic_year,study_year,semester,kind,track_code)
);
create index program_subjects_lookup on public.program_subjects(program_id,academic_year,study_year,semester);
alter table public.profiles add column study_track text check(study_track in ('BU81','BU82'));
alter table public.user_subjects add column purpose text not null default 'studying' check(purpose in ('studying','repeating','help'));

insert into public.subjects(id,faculty_id,code,name_sl,name_en) values
('30000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000001','62U036','Osnove informacijskih sistemov','Fundamentals of Information Systems'),
('30000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000001','62U005','Reševanje problemov s programiranjem','Problem Solving with Programming'),
('30000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000001','61U002','Osnove računalniških sistemov','Fundamentals of Computer Systems'),
('30000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000001','62U129','Modeliranje poslovnih procesov','Business Process Modelling'),
('30000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000001','61U007','Diskretne strukture','Discrete Structures'),
('30000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000001','62U120','Objektno programiranje v Javi','Object-Oriented Programming in Java'),
('30000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000001','62U121','Podatkovne baze I','Databases I'),
('30000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000001','62U122','Osnove spletnih tehnologij','Fundamentals of Web Technologies'),
('30000000-0000-4000-8000-000000000014','10000000-0000-4000-8000-000000000001','62U236','Praktikum I','Practical Training I'),
('30000000-0000-4000-8000-000000000015','10000000-0000-4000-8000-000000000001','62U027','Statistika','Statistics'),
('30000000-0000-4000-8000-000000000016','10000000-0000-4000-8000-000000000001','62U011','Razvoj informacijskih sistemov','Information Systems Development'),
('30000000-0000-4000-8000-000000000017','10000000-0000-4000-8000-000000000001','15U165','Linearna algebra','Linear Algebra'),
('30000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000001','62U232','Inteligentni sistemi in strojno učenje','Intelligent Systems and Machine Learning'),
('30000000-0000-4000-8000-000000000019','10000000-0000-4000-8000-000000000001','62U209','Orodja in okolja za razvoj spletnih rešitev','Frameworks and Environments for Web Solutions'),
('30000000-0000-4000-8000-000000000020','10000000-0000-4000-8000-000000000001','62U233','Izbirni predmet I','Elective Course I'),
('30000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000001','61U167','Matematična analiza','Mathematical Analysis'),
('30000000-0000-4000-8000-000000000022','10000000-0000-4000-8000-000000000001','62U016','Podatkovne baze II','Databases II'),
('30000000-0000-4000-8000-000000000023','10000000-0000-4000-8000-000000000001','62U017','Arhitekture IS in vzorci','Information Systems Architectures and Patterns'),
('30000000-0000-4000-8000-000000000024','10000000-0000-4000-8000-000000000001','62U237','Osnove informacijske varnosti','Fundamentals of Information Security'),
('30000000-0000-4000-8000-000000000025','10000000-0000-4000-8000-000000000001','62U015','Praktikum II','Practical Training II'),
('30000000-0000-4000-8000-000000000026','10000000-0000-4000-8000-000000000001','62U229','Inteligentno upravljanje procesov','Intelligent Process Management'),
('30000000-0000-4000-8000-000000000027','10000000-0000-4000-8000-000000000001','62U231','Tehnologije integracije in digitalizacije storitev','Service Integration and Digitalisation Technologies'),
('30000000-0000-4000-8000-000000000029','10000000-0000-4000-8000-000000000001','62U013','Modeli in odločitveni sistemi','Models and Decision Systems'),
('30000000-0000-4000-8000-000000000030','10000000-0000-4000-8000-000000000001','62U053','Izbirni predmet II','Elective Course II'),
('30000000-0000-4000-8000-000000000031','10000000-0000-4000-8000-000000000001','62U189','Vodenje projektov informacijskih sistemov','Information Systems Project Management'),
('30000000-0000-4000-8000-000000000032','10000000-0000-4000-8000-000000000001','62U230','Arhitekture velepodatkov','Big Data Architectures'),
('30000000-0000-4000-8000-000000000033','10000000-0000-4000-8000-000000000001','70U036','Praktikum: spletni sistemi in vsebine','Practical Training: Web Systems and Content'),
('30000000-0000-4000-8000-000000000034','10000000-0000-4000-8000-000000000001','62U190','Projekt','Project'),
('30000000-0000-4000-8000-000000000035','10000000-0000-4000-8000-000000000001','62U249','Prosto izbirni predmet','Free Elective Course'),
('30000000-0000-4000-8000-000000000036','10000000-0000-4000-8000-000000000001','62U186','Zagotavljanje kakovosti','Quality Assurance'),
('30000000-0000-4000-8000-000000000037','10000000-0000-4000-8000-000000000001','62U187','Digitalna forenzika','Digital Forensics'),
('30000000-0000-4000-8000-000000000038','10000000-0000-4000-8000-000000000001','62U188','Kibernetska varnost','Cybersecurity')
on conflict(id) do update set code=excluded.code,name_sl=excluded.name_sl,name_en=excluded.name_en;

insert into public.program_subjects(program_id,subject_id,academic_year,study_year,semester,kind,track_code,source_url,source_updated_at)
select '20000000-0000-4000-8000-000000000001',x.subject_id,'2026/2027',x.study_year,x.semester,x.kind,x.track_code,
 'https://feri.um.si/site/assets/files/12613/un_ipt_izvedbeni_predmetnik_2026_27.pdf','2026-12-11'::date
from (values
('30000000-0000-4000-8000-000000000006'::uuid,1,'winter','required',null::text),('30000000-0000-4000-8000-000000000007',1,'winter','required',null),('30000000-0000-4000-8000-000000000008',1,'winter','required',null),('30000000-0000-4000-8000-000000000009',1,'winter','required',null),('30000000-0000-4000-8000-000000000010',1,'winter','required',null),
('30000000-0000-4000-8000-000000000011',1,'summer','required',null),('30000000-0000-4000-8000-000000000012',1,'summer','required',null),('30000000-0000-4000-8000-000000000013',1,'summer','required',null),('30000000-0000-4000-8000-000000000014',1,'summer','required',null),('30000000-0000-4000-8000-000000000015',1,'summer','required',null),
('30000000-0000-4000-8000-000000000016',2,'winter','required',null),('30000000-0000-4000-8000-000000000017',2,'winter','required',null),('30000000-0000-4000-8000-000000000018',2,'winter','required',null),('30000000-0000-4000-8000-000000000019',2,'winter','required',null),('30000000-0000-4000-8000-000000000020',2,'winter','elective',null),
('30000000-0000-4000-8000-000000000021',2,'summer','required',null),('30000000-0000-4000-8000-000000000022',2,'summer','required',null),('30000000-0000-4000-8000-000000000023',2,'summer','required',null),('30000000-0000-4000-8000-000000000024',2,'summer','required',null),('30000000-0000-4000-8000-000000000025',2,'summer','required',null),
('30000000-0000-4000-8000-000000000026',3,'winter','track','BU81'),('30000000-0000-4000-8000-000000000027',3,'winter','required',null),('30000000-0000-4000-8000-000000000003',3,'winter','track','BU81'),('30000000-0000-4000-8000-000000000029',3,'winter','track','BU81'),('30000000-0000-4000-8000-000000000030',3,'winter','elective','BU81'),
('30000000-0000-4000-8000-000000000027',3,'winter','required','BU82'),('30000000-0000-4000-8000-000000000036',3,'winter','track','BU82'),('30000000-0000-4000-8000-000000000037',3,'winter','track','BU82'),('30000000-0000-4000-8000-000000000038',3,'winter','track','BU82'),('30000000-0000-4000-8000-000000000030',3,'winter','elective','BU82'),
('30000000-0000-4000-8000-000000000031',3,'summer','required',null),('30000000-0000-4000-8000-000000000032',3,'summer','required',null),('30000000-0000-4000-8000-000000000033',3,'summer','required',null),('30000000-0000-4000-8000-000000000034',3,'summer','required',null),('30000000-0000-4000-8000-000000000035',3,'summer','elective',null)
) as x(subject_id,study_year,semester,kind,track_code)
on conflict(program_id,subject_id,academic_year,study_year,semester,kind,track_code) do update set source_url=excluded.source_url,source_updated_at=excluded.source_updated_at;

create table public.tutor_profiles (
 user_id uuid primary key references public.profiles on delete cascade,
 program_id uuid not null references public.programs on delete restrict,
 is_active boolean not null default false,
 bio text not null default '' check(char_length(bio)<=1200),
 experience text not null default '' check(char_length(experience)<=1200),
 availability text not null default '' check(char_length(availability)<=500),
 meeting_mode text not null default 'either' check(meeting_mode in ('in_person','remote','either')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger tutor_profiles_updated before update on public.tutor_profiles for each row execute function public.touch_updated_at();
create table public.tutor_subjects (
 tutor_id uuid not null references public.tutor_profiles(user_id) on delete cascade,
 program_subject_id uuid not null references public.program_subjects on delete cascade,
 created_at timestamptz not null default now(), primary key(tutor_id,program_subject_id)
);
create index tutor_subjects_offer on public.tutor_subjects(program_subject_id,tutor_id);
create table public.tutoring_requests (
 id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles on delete cascade,
 tutor_id uuid not null references public.tutor_profiles(user_id) on delete cascade,
 program_subject_id uuid not null references public.program_subjects on delete restrict,
 proposed_at timestamptz not null, message text not null check(char_length(trim(message)) between 5 and 1500),
 status text not null default 'pending' check(status in ('pending','accepted','rejected','cancelled')),
 group_id uuid unique references public.groups on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(student_id<>tutor_id)
);
create index tutoring_requests_inbox on public.tutoring_requests(tutor_id,status,created_at desc);
create index tutoring_requests_student on public.tutoring_requests(student_id,created_at desc);
create trigger tutoring_requests_updated before update on public.tutoring_requests for each row execute function public.touch_updated_at();

create table public.catalog_suggestions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references public.profiles on delete cascade,
 kind text not null check(kind in ('university','faculty','program','subject')),
 name text not null check(char_length(trim(name)) between 3 and 160), details text not null default '' check(char_length(details)<=1000),
 faculty_id uuid references public.faculties on delete set null, program_id uuid references public.programs on delete set null,
 created_at timestamptz not null default now()
);

alter table public.universities enable row level security;
drop policy catalog_read on public.faculties;
create policy catalog_read on public.universities for select to authenticated using(true);
create policy catalog_read on public.faculties for select to authenticated using(true);
create policy catalog_read on public.program_subjects for select to authenticated using(true);
alter table public.program_subjects enable row level security;
alter table public.tutor_profiles enable row level security;
alter table public.tutor_subjects enable row level security;
alter table public.tutoring_requests enable row level security;
alter table public.catalog_suggestions enable row level security;
create policy own_tutor_profile_read on public.tutor_profiles for select to authenticated using(user_id=(select auth.uid()));
create policy own_tutor_profile_write on public.tutor_profiles for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.program_id=program_id));
create policy tutor_subject_read on public.tutor_subjects for select to authenticated using(tutor_id=(select auth.uid()));
create policy tutor_subject_write on public.tutor_subjects for all to authenticated using(tutor_id=(select auth.uid())) with check(tutor_id=(select auth.uid()) and exists(select 1 from public.tutor_profiles tp join public.program_subjects ps on ps.program_id=tp.program_id where tp.user_id=(select auth.uid()) and ps.id=program_subject_id));
create policy tutoring_request_read on public.tutoring_requests for select to authenticated using(student_id=(select auth.uid()) or tutor_id=(select auth.uid()));
create policy tutoring_request_create on public.tutoring_requests for insert to authenticated with check(
 student_id=(select auth.uid()) and exists(select 1 from public.tutor_profiles tp join public.tutor_subjects ts on ts.tutor_id=tp.user_id where tp.user_id=tutoring_requests.tutor_id and tp.is_active and ts.program_subject_id=tutoring_requests.program_subject_id)
);
create policy catalog_suggestions_read on public.catalog_suggestions for select to authenticated using(user_id=(select auth.uid()));
create policy catalog_suggestions_create on public.catalog_suggestions for insert to authenticated with check(user_id=(select auth.uid()));

create function public.save_tutor_profile(p_program_id uuid,p_is_active boolean,p_bio text,p_experience text,p_availability text,p_meeting_mode text,p_offer_ids uuid[]) returns void
language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated'; end if;
 if p_bio is null or char_length(p_bio)>1200 or p_experience is null or char_length(p_experience)>1200 or p_availability is null or char_length(p_availability)>500 then raise exception 'invalid_input'; end if;
 if p_program_id is null and not p_is_active then
  update public.tutor_profiles set is_active=false where user_id=auth.uid();
  delete from public.tutor_subjects where tutor_id=auth.uid();
  return;
 end if;
 if not exists(select 1 from public.profiles where id=auth.uid() and program_id=p_program_id) then raise exception 'invalid_program'; end if;
 if exists(select 1 from unnest(coalesce(p_offer_ids,'{}')) x where not exists(select 1 from public.program_subjects ps where ps.id=x and ps.program_id=p_program_id)) then raise exception 'invalid_subject'; end if;
 insert into public.tutor_profiles(user_id,program_id,is_active,bio,experience,availability,meeting_mode)
 values(auth.uid(),p_program_id,p_is_active,p_bio,p_experience,p_availability,p_meeting_mode)
 on conflict(user_id) do update set program_id=excluded.program_id,is_active=excluded.is_active,bio=excluded.bio,experience=excluded.experience,availability=excluded.availability,meeting_mode=excluded.meeting_mode;
 delete from public.tutor_subjects where tutor_id=auth.uid();
 insert into public.tutor_subjects(tutor_id,program_subject_id) select auth.uid(),x from unnest(coalesce(p_offer_ids,'{}')) x on conflict do nothing;
 if p_is_active and cardinality(coalesce(p_offer_ids,'{}'))=0 then raise exception 'tutor_subject_required'; end if;
end; $$;

create function public.discover_tutors(p_program_id uuid default null,p_subject_id uuid default null,p_study_year integer default null,p_meeting_mode text default null)
returns table(tutor_id uuid,display_name text,program_id uuid,program_name_sl text,program_name_en text,bio text,experience text,availability text,meeting_mode text,subject_id uuid,subject_name_sl text,subject_name_en text,study_year integer,semester text,kind text,track_code text)
language sql stable security definer set search_path='' as $$
 select tp.user_id,pr.display_name,tp.program_id,pg.name_sl,pg.name_en,tp.bio,tp.experience,tp.availability,tp.meeting_mode,s.id,s.name_sl,s.name_en,ps.study_year,ps.semester,ps.kind,ps.track_code
 from public.tutor_profiles tp join public.profiles pr on pr.id=tp.user_id join public.programs pg on pg.id=tp.program_id
 join public.tutor_subjects ts on ts.tutor_id=tp.user_id join public.program_subjects ps on ps.id=ts.program_subject_id join public.subjects s on s.id=ps.subject_id
 where tp.is_active and (p_program_id is null or tp.program_id=p_program_id) and (p_subject_id is null or s.id=p_subject_id)
 and (p_study_year is null or ps.study_year=p_study_year) and (p_meeting_mode is null or p_meeting_mode='either' or tp.meeting_mode=p_meeting_mode or tp.meeting_mode='either')
 order by pr.display_name,ps.study_year,s.name_sl;
$$;

create function public.respond_tutoring_request(p_request_id uuid,p_accept boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.tutoring_requests%rowtype; ps public.program_subjects%rowtype; s public.subjects%rowtype; tp public.tutor_profiles%rowtype; gid uuid;
begin
 select * into r from public.tutoring_requests where id=p_request_id for update;
 if not found or r.tutor_id<>auth.uid() then raise exception 'not_allowed'; end if;
 if r.status='accepted' and p_accept then return r.group_id; end if;
 if r.status<>'pending' then raise exception 'request_already_handled'; end if;
 if not p_accept then update public.tutoring_requests set status='rejected' where id=r.id; return null; end if;
 select * into ps from public.program_subjects where id=r.program_subject_id;
 select * into s from public.subjects where id=ps.subject_id;
 select * into tp from public.tutor_profiles where user_id=auth.uid() and is_active;
 if not found then raise exception 'not_allowed'; end if;
 insert into public.groups(owner_id,subject_id,name,description,visibility,meeting_mode,study_style)
 values(auth.uid(),s.id,'Učno srečanje – '||s.name_sl,'Zasebna skupina za sprejeto prošnjo za učno srečanje.','private',tp.meeting_mode,'discussion') returning id into gid;
 insert into public.group_members(group_id,user_id,role) values(gid,r.tutor_id,'owner'),(gid,r.student_id,'member');
 update public.tutoring_requests set status='accepted',group_id=gid where id=r.id;
 return gid;
end; $$;
revoke all on function public.save_tutor_profile(uuid,boolean,text,text,text,text,uuid[]),public.discover_tutors(uuid,uuid,integer,text),public.respond_tutoring_request(uuid,boolean) from public,anon;
grant execute on function public.save_tutor_profile(uuid,boolean,text,text,text,text,uuid[]),public.discover_tutors(uuid,uuid,integer,text),public.respond_tutoring_request(uuid,boolean) to authenticated;

create function public.update_student_profile_v2(p_display_name text,p_faculty_id uuid default null,p_program_id uuid default null,p_study_year integer default null,p_study_track text default null,p_subjects jsonb default '[]',p_meeting_mode text default 'either',p_study_style text default 'either') returns void
language plpgsql security invoker set search_path='' as $$
declare item jsonb; sid uuid; purpose_value text;
begin
 if auth.uid() is null then raise exception 'not_authenticated'; end if;
 if p_program_id is not null and not exists(select 1 from public.programs where id=p_program_id and faculty_id=p_faculty_id) then raise exception 'invalid_program'; end if;
 if p_study_track is not null and p_program_id is distinct from '20000000-0000-4000-8000-000000000001'::uuid then raise exception 'invalid_track'; end if;
 update public.profiles set display_name=p_display_name,faculty_id=p_faculty_id,program_id=p_program_id,study_year=p_study_year,study_track=p_study_track where id=auth.uid();
 delete from public.user_subjects where user_id=auth.uid();
 for item in select value from jsonb_array_elements(coalesce(p_subjects,'[]'::jsonb)) loop
  sid:=(item->>'id')::uuid; purpose_value:=item->>'purpose';
  if purpose_value not in ('studying','repeating','help') or not exists(select 1 from public.program_subjects ps where ps.subject_id=sid and ps.program_id=p_program_id) then raise exception 'invalid_subject'; end if;
  insert into public.user_subjects(user_id,subject_id,purpose) values(auth.uid(),sid,purpose_value) on conflict(user_id,subject_id) do update set purpose=excluded.purpose;
 end loop;
 insert into public.study_preferences(user_id,meeting_mode,study_style) values(auth.uid(),p_meeting_mode,p_study_style)
 on conflict(user_id) do update set meeting_mode=excluded.meeting_mode,study_style=excluded.study_style;
end; $$;
revoke all on function public.update_student_profile_v2(text,uuid,uuid,integer,text,jsonb,text,text) from public,anon;
grant execute on function public.update_student_profile_v2(text,uuid,uuid,integer,text,jsonb,text,text) to authenticated;

create or replace function public.handle_new_student() returns trigger
language plpgsql security definer set search_path='' as $$
declare f_id uuid; p_id uuid; y integer; tr text; item text; sid uuid;
begin
 begin f_id:=nullif(new.raw_user_meta_data->>'faculty_id','')::uuid; exception when others then f_id:=null; end;
 begin p_id:=nullif(new.raw_user_meta_data->>'program_id','')::uuid; exception when others then p_id:=null; end;
 begin y:=nullif(new.raw_user_meta_data->>'study_year','')::integer; exception when others then y:=null; end;
 tr:=nullif(new.raw_user_meta_data->>'study_track','');
 if not exists(select 1 from public.programs where id=p_id and faculty_id=f_id) then f_id:=null;p_id:=null;end if;
 if y not between 1 and 8 then y:=null;end if;
 if p_id is distinct from '20000000-0000-4000-8000-000000000001'::uuid or tr not in ('BU81','BU82') then tr:=null;end if;
 insert into public.profiles(id,display_name,locale,faculty_id,program_id,study_year,study_track)
 values(new.id,left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'),''),'Student'),80),case when new.raw_user_meta_data->>'locale'='en' then 'en' else 'sl' end,f_id,p_id,y,tr);
 insert into public.study_preferences(user_id) values(new.id);
 if p_id is not null and jsonb_typeof(new.raw_user_meta_data->'subject_ids')='array' then
  for item in select jsonb_array_elements_text(new.raw_user_meta_data->'subject_ids') loop
   begin sid:=item::uuid; exception when others then continue; end;
   insert into public.user_subjects(user_id,subject_id) select new.id,sid where exists(select 1 from public.program_subjects where program_id=p_id and subject_id=sid) on conflict do nothing;
  end loop;
 end if;
 return new;
end; $$;

create or replace function public.save_student_subject_purposes(p_subjects jsonb) returns void
language plpgsql security invoker set search_path='' as $$
declare item jsonb; sid uuid; purpose_value text;
begin
 if auth.uid() is null then raise exception 'not_authenticated'; end if;
 for item in select value from jsonb_array_elements(coalesce(p_subjects,'[]'::jsonb)) loop
  sid:=(item->>'id')::uuid;purpose_value:=item->>'purpose';
  if purpose_value not in ('studying','repeating','help') then raise exception 'invalid_purpose';end if;
  update public.user_subjects set purpose=purpose_value where user_id=auth.uid() and subject_id=sid;
 end loop;
end; $$;
revoke all on function public.save_student_subject_purposes(jsonb) from public,anon;
grant execute on function public.save_student_subject_purposes(jsonb) to authenticated;

create function public.submit_tutoring_request(p_tutor_id uuid,p_program_subject_id uuid,p_proposed_at timestamptz,p_message text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare request_id uuid;
begin
 if auth.uid() is null then raise exception 'not_authenticated';end if;
 if p_message is null or char_length(trim(p_message)) not between 5 and 1500 or p_proposed_at<now() then raise exception 'invalid_input';end if;
 if not exists(select 1 from public.tutor_profiles tp join public.tutor_subjects ts on ts.tutor_id=tp.user_id where tp.user_id=p_tutor_id and tp.is_active and ts.program_subject_id=p_program_subject_id) then raise exception 'not_allowed';end if;
 insert into public.tutoring_requests(student_id,tutor_id,program_subject_id,proposed_at,message)
 values(auth.uid(),p_tutor_id,p_program_subject_id,p_proposed_at,p_message) returning id into request_id;
 return request_id;
end; $$;
revoke all on function public.submit_tutoring_request(uuid,uuid,timestamptz,text) from public,anon;
grant execute on function public.submit_tutoring_request(uuid,uuid,timestamptz,text) to authenticated;

create function public.deactivate_tutor_profile() returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'not_authenticated';end if;
 update public.tutor_profiles set is_active=false where user_id=auth.uid();
 delete from public.tutor_subjects where tutor_id=auth.uid();
end; $$;
revoke all on function public.deactivate_tutor_profile() from public,anon;
grant execute on function public.deactivate_tutor_profile() to authenticated;

create policy catalog_public_read on public.universities for select to anon,authenticated using(true);
create policy catalog_public_read on public.faculties for select to anon,authenticated using(true);
create policy catalog_public_read on public.programs for select to anon,authenticated using(true);
create policy catalog_public_read on public.subjects for select to anon,authenticated using(true);
create policy catalog_public_read on public.program_subjects for select to anon,authenticated using(true);

create function public.my_tutoring_requests() returns table(id uuid,student_id uuid,tutor_id uuid,student_name text,tutor_name text,subject_id uuid,subject_name_sl text,subject_name_en text,study_year integer,semester text,proposed_at timestamptz,message text,status text,group_id uuid,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select r.id,r.student_id,r.tutor_id,sp.display_name,tp.display_name,s.id,s.name_sl,s.name_en,ps.study_year,ps.semester,r.proposed_at,r.message,r.status,r.group_id,r.created_at
 from public.tutoring_requests r join public.profiles sp on sp.id=r.student_id join public.profiles tp on tp.id=r.tutor_id
 join public.program_subjects ps on ps.id=r.program_subject_id join public.subjects s on s.id=ps.subject_id
 where auth.uid() in (r.student_id,r.tutor_id) order by r.created_at desc;
$$;
revoke all on function public.my_tutoring_requests() from public,anon;
grant execute on function public.my_tutoring_requests() to authenticated;
