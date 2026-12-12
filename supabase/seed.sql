insert into public.faculties(id,code,name_sl,name_en) values
('10000000-0000-4000-8000-000000000001','FERI','Fakulteta za elektrotehniko, računalništvo in informatiko','Faculty of Electrical Engineering and Computer Science'),
('10000000-0000-4000-8000-000000000002','FE','Fakulteta za elektrotehniko','Faculty of Electrical Engineering');
insert into public.programs(id,faculty_id,name_sl,name_en) values
('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Informatika in podatkovne tehnologije','Informatics and Data Technologies'),
('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Računalništvo in informacijske tehnologije','Computer Science and Information Technologies'),
('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','Elektrotehnika','Electrical Engineering');
insert into public.subjects(id,faculty_id,name_sl,name_en) values
('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Programiranje','Programming'),
('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','Podatkovne baze','Databases'),
('30000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','Razvoj vseprisotnih informacijskih rešitev','Ubiquitous Information Solutions'),
('30000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','Matematika','Mathematics'),
('30000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000002','Električna vezja','Electrical Circuits');
