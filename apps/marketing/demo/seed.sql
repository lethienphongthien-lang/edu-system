\set ON_ERROR_STOP on
\getenv demo_password EDU_MARKETING_DEMO_PASSWORD
BEGIN;
DO $$ BEGIN
  IF current_database() !~ '^edu_directory_local_marketing_demo_[0-9]{8}$' OR inet_server_addr() IS NOT NULL
    OR EXISTS (SELECT 1 FROM directory.student) OR EXISTS (SELECT 1 FROM public."User") THEN
    RAISE EXCEPTION 'Nạp demo qua socket PostgreSQL vào DB marketing local trống';
  END IF;
END $$;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TEMP TABLE demo_year ON COMMIT DROP AS SELECT edu.cur_school_year() AS year;
INSERT INTO public."User"(id,username,"passwordHash","fullName",role,"superAdmin","mustChangePassword","updatedAt")
VALUES ('demo-admin','demo-quan-tri',crypt(:'demo_password',gen_salt('bf',10)),'Quản trị Demo','ADMIN',true,false,now());

INSERT INTO edu."User"(id,"accountId",email,roles,"onboardedAt","updatedAt")
VALUES ('demo-admin-edu','demo-admin','quan-tri@example.invalid',ARRAY['ADMIN','PRINCIPAL']::edu."Role"[],now(),now());

INSERT INTO edu."SchoolSetting"(id,"schoolName","updatedAt") VALUES ('school','THPT Minh An · Trường demo',now());
SELECT edu.syncing_begin();
INSERT INTO public."SchoolYear"("startYear","week1Start")
SELECT year,make_date(year,9,5)::text FROM demo_year;
INSERT INTO directory.academic_year(id,"yearName","schoolYear","startDate","endDate")
SELECT 'demo-year',year||'-'||(year+1),year,make_date(year,9,5),make_date(year+1,5,31) FROM demo_year;
INSERT INTO edu."AcademicTerm"(id,"academicYearId","termName","startDate","endDate")
SELECT 'demo-hk1','demo-year','HK1',make_date(year,9,5),make_date(year+1,1,15) FROM demo_year
UNION ALL SELECT 'demo-hk2','demo-year','HK2',make_date(year+1,1,16),make_date(year+1,5,31) FROM demo_year;
SELECT edu.syncing_end('');

INSERT INTO edu."GradeLevel"(id,"gradeName","sortOrder")
SELECT 'demo-grade-'||g,'Khối '||g,g FROM generate_series(10,12) g;
INSERT INTO edu."Room"(id,"roomName","roomType",capacity)
SELECT 'demo-room-'||n, 'P.'||(100+n),'THUONG',40 FROM generate_series(1,6) n;
CREATE TEMP TABLE demo_classes ON COMMIT DROP AS
SELECT n, 'demo-class-'||n AS id, (10+((n-1)/2))::text||'A'||((n-1)%2+1) AS label, 10+((n-1)/2) AS grade
FROM generate_series(1,6) n;

INSERT INTO directory.school_class(id,"className","gradeLevelId","academicYearId","roomId")
SELECT id,label,'demo-grade-'||grade,'demo-year','demo-room-'||n FROM demo_classes;

CREATE TEMP TABLE demo_students ON COMMIT DROP AS
SELECT n, 'demo-student-'||n AS id, 'MA-'||lpad(n::text,4,'0') AS code, c.id AS class_id,
  (ARRAY['Nguyễn','Trần','Lê','Phạm','Hoàng','Phan','Võ','Đặng','Bùi','Đỗ','Hồ','Ngô'])[(n-1)%12+1]||' '||
  (ARRAY['Minh','Gia','An','Thanh','Bảo','Tuệ','Khánh','Đức','Hải','Hoài','Trúc','Ngọc','Nhật','Quỳnh','Mai'])[((n-1)/12)%15+1]||' '||
  (ARRAY['Anh','Bình','Chi','Duy','Hà','Khang','Lâm','My','Nam','Phúc','Quân','Thư'])[((n-1)/7)%12+1] AS name
FROM generate_series(1,180) n JOIN (SELECT n AS class_number,id FROM demo_classes) c ON c.class_number=(n-1)/30+1;

INSERT INTO public."User"(id,username,"passwordHash","fullName",role,"updatedAt")
SELECT id||'-account',code,'!disabled-demo-login',name,'EXTERNAL',now() FROM demo_students;

INSERT INTO edu."User"(id,"accountId",email,roles,"updatedAt")
SELECT id||'-edu',id||'-account',lower(code)||'@example.invalid',ARRAY['STUDENT']::edu."Role"[],now() FROM demo_students;

INSERT INTO directory.student(id,code,"userId","fullName",gender)
SELECT id,code,id||'-edu',name,CASE WHEN n%2=0 THEN 'FEMALE' ELSE 'MALE' END FROM demo_students;

INSERT INTO directory.enrollment(id,"studentId","schoolClassId","academicYearId")
SELECT id||'-enrollment',id,class_id,'demo-year' FROM demo_students;

UPDATE public."MemberData" m SET "isDoanVien"=(s.n%5<>0), "totalPoints"=(s.n*13)%74,
  "volunteerMinutes"=(s.n%8)*60
FROM demo_students s JOIN directory.student d ON d.id=s.id WHERE m.id=d."memberId";

CREATE TEMP TABLE demo_teachers ON COMMIT DROP AS
SELECT n, (ARRAY['Trần Minh Hòa','Nguyễn Thanh Hà','Lê An Bình','Phạm Minh Thư','Võ Hoài Nam','Đỗ Gia Linh'])[n] AS name
FROM generate_series(1,6) n;
INSERT INTO public."User"(id,username,"passwordHash","fullName",role,"updatedAt")
SELECT 'demo-gv-acc-'||n,'demo-gv-'||n,'!disabled-demo-login',name,'EXTERNAL',now() FROM demo_teachers;
INSERT INTO edu."User"(id,"accountId",email,roles,"updatedAt")
SELECT 'demo-gv-edu-'||n,'demo-gv-acc-'||n,'gv-'||n||'@example.invalid',
  ARRAY['HOMEROOM_TEACHER','SUBJECT_TEACHER']::edu."Role"[],now() FROM demo_teachers;
INSERT INTO edu."Teacher"(id,"userId","fullName")
SELECT 'demo-gv-'||n,'demo-gv-edu-'||n,name FROM demo_teachers;
UPDATE directory.school_class c SET "homeroomTeacherId"='demo-gv-'||d.n FROM demo_classes d WHERE c.id=d.id;

INSERT INTO edu."Subject"(id,"subjectName","defaultPeriodsPerWeek")
VALUES ('demo-mon-toan','Toán',4),('demo-mon-van','Ngữ văn',3),('demo-mon-anh','Tiếng Anh',3);
INSERT INTO edu."ClassSubject"("schoolClassId","subjectId")
SELECT c.id,s.id FROM demo_classes c CROSS JOIN edu."Subject" s;
INSERT INTO edu."ClassSubjectAssignment"(id,"schoolClassId","subjectId","teacherId","academicTermId")
SELECT c.id||'-'||s.id,c.id,s.id,'demo-gv-'||c.n,'demo-hk1'
FROM demo_classes c CROSS JOIN edu."Subject" s;
INSERT INTO edu."SubjectTermAverage"(id,"studentId","assignmentId","academicTermId","averageValue")
SELECT d.id||'-'||a.id,d.id,a.id,'demo-hk1',4.7+((d.n*17+length(a.id)*11)%52)/10.0
FROM demo_students d JOIN edu."ClassSubjectAssignment" a ON a."schoolClassId"=d.class_id;

INSERT INTO public."ActivityCategory"(id,name,"updatedAt")
VALUES ('demo-vol','Tình nguyện',now()),('demo-study','Học tập',now()),('demo-sport','Thể thao',now());
INSERT INTO public."Activity"(id,title,location,"startAt","endAt","categoryId","qrNonce","createdById",points,"updatedAt")
SELECT 'demo-act-'||n,t,l,now()+make_interval(days=>offset_days),now()+make_interval(days=>offset_days,hours=>2),
  cat,'demo-nonce-'||n,'demo-admin',points,now()
FROM (VALUES
  (1,'Ngày hội Đọc sách','Thư viện',-6,'demo-study',10),
  (2,'Thứ bảy xanh','Sân trường',-12,'demo-vol',15),
  (3,'Giải bóng chuyền liên chi đoàn','Nhà đa năng',-25,'demo-sport',10),
  (4,'Góc học tập sáng tạo','Phòng sinh hoạt chung',5,'demo-study',10),
  (5,'Tiếp sức đến trường','Sân trường',12,'demo-vol',15),
  (6,'Đổi sách cuối tuần','Thư viện',19,'demo-study',5),
  (7,'Câu lạc bộ khoa học','Phòng STEM',-52,'demo-study',5),
  (8,'Ngày hội thể thao','Sân trường',-82,'demo-sport',10)
) a(n,t,l,offset_days,cat,points);

INSERT INTO library."LibraryBookTitle"(id,code,title,author,category,"shelfLocation",classification,"totalCopies")
SELECT 'demo-book-'||n,'DS-'||lpad(n::text,3,'0'),title,author,category,shelf,ddc,5
FROM (VALUES
  (1,'Nhập môn tư duy khoa học','Phòng học liệu Minh An','Khoa học','Kệ A1','500'),
  (2,'Cẩm nang học tập chủ động','Nhóm học liệu Minh An','Kỹ năng','Kệ B2','371'),
  (3,'Tuyển tập bài đọc tiếng Anh','Phòng học liệu Minh An','Ngoại ngữ','Kệ C1','420'),
  (4,'Sổ tay Toán ứng dụng','Nhóm học liệu Minh An','Toán học','Kệ A2','510'),
  (5,'Bài đọc về thiên nhiên','Phòng học liệu Minh An','Khoa học','Kệ A1','508'),
  (6,'Văn học qua các thời kỳ','Nhóm học liệu Minh An','Văn học','Kệ B1','800'),
  (7,'Khám phá lịch sử Việt Nam','Phòng học liệu Minh An','Lịch sử','Kệ D1','959'),
  (8,'Thiết kế dự án STEM','Nhóm học liệu Minh An','Công nghệ','Kệ A3','600'),
  (9,'Kỹ năng thuyết trình','Phòng học liệu Minh An','Kỹ năng','Kệ B2','808'),
  (10,'Môi trường quanh em','Nhóm học liệu Minh An','Khoa học','Kệ A1','577'),
  (11,'Đọc hiểu bản đồ','Phòng học liệu Minh An','Địa lý','Kệ D2','912'),
  (12,'Thực hành tin học','Nhóm học liệu Minh An','Công nghệ','Kệ A3','004')
) b(n,title,author,category,shelf,ddc);

INSERT INTO library."LibraryBookCopy"(id,"bookTitleId","copyCode",condition,status,"acquiredOn")
SELECT 'demo-copy-'||n,'demo-book-'||((n-1)/5+1),'TV-'||lpad(n::text,4,'0'),'Tốt',
  (CASE WHEN n<=9 THEN 'BORROWED' WHEN n=60 THEN 'REFERENCE' ELSE 'AVAILABLE' END)::library."BookCopyStatus",current_date-45
FROM generate_series(1,60) n;
INSERT INTO library."Borrower"(id,"studentId") SELECT 'demo-reader-'||n,id FROM demo_students WHERE n<=42;

INSERT INTO library."LibraryLoan"(id,"loanCode","borrowerId","borrowedDate","dueDate","returnedDate",status)
SELECT 'demo-loan-'||n,'PM-'||lpad(n::text,4,'0'),'demo-reader-'||n,
  now()-make_interval(days=>CASE WHEN n<=3 THEN 18+n WHEN n<=9 THEN n ELSE 6*n END),
  now()+make_interval(days=>CASE WHEN n<=3 THEN -n WHEN n<=9 THEN n-2 ELSE 14-6*n END),
  CASE WHEN n>9 THEN now()-make_interval(days=>6*n-8) END,
  (CASE WHEN n<=3 THEN 'OVERDUE' WHEN n<=9 THEN 'BORROWED' ELSE 'RETURNED' END)::library."LoanStatus"
FROM generate_series(1,42) n;
INSERT INTO library."LibraryLoanItem"(id,"loanId","bookCopyId",status,"returnedDate","createdAt")
SELECT l.id||'-item',l.id,'demo-copy-'||n,l.status,l."returnedDate",l."borrowedDate"
FROM generate_series(1,42) n JOIN library."LibraryLoan" l ON l.id='demo-loan-'||n;

INSERT INTO library."Activity"(actor,action,"entityId",detail) VALUES
  ('demo-admin','CHECKOUT','demo-loan-9','PM-0009 · 1 cuốn'),
  ('demo-admin','CHECKIN','demo-loan-42','1 cuốn'),
  ('demo-admin','ACCESSION','demo-book-12','5 bản sao'),
  ('demo-admin','BORROWER_LINK','demo-reader-5',null);
COMMIT;
