\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() !~ '^edu_directory_local_marketing_demo_[0-9]{8}$' OR inet_server_addr() IS NOT NULL
    OR NOT EXISTS (SELECT 1 FROM directory.student WHERE id='demo-student-1') THEN
    RAISE EXCEPTION 'Chỉ bổ sung dữ liệu theo dõi vào DB marketing local đã seed';
  END IF;
END $$;

INSERT INTO edu."TimetableVersion"(id,"academicTermId","startsOn")
SELECT 'demo-timetable',id,"startDate" FROM edu."AcademicTerm" WHERE id='demo-hk1'
ON CONFLICT DO NOTHING;

INSERT INTO edu."TimetableSlot"("versionId",id,"schoolClassId","assignmentId","roomId","academicTermId","dayOfWeek","periodNo")
SELECT 'demo-timetable',a.id||'-slot-'||day,c.id,a.id,c."roomId",'demo-hk1',day,
  CASE a."subjectId" WHEN 'demo-mon-toan' THEN 1 WHEN 'demo-mon-van' THEN 2 ELSE 3 END
FROM edu."ClassSubjectAssignment" a JOIN directory.school_class c ON c.id=a."schoolClassId"
CROSS JOIN generate_series(2,7) AS day
WHERE a.id LIKE 'demo-%'
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE demo_logs ON COMMIT DROP AS
SELECT slot.id||'-log-'||d AS id,slot.id AS slot_id,slot."schoolClassId" AS class_id,d AS day_offset,
  (current_date-d)::timestamp - interval '7 hours' AS log_date,
  CASE WHEN (d*7+slot."periodNo"*4+right(slot."schoolClassId",1)::int)%9=0 THEN 2
       WHEN (d+slot."periodNo"+right(slot."schoolClassId",1)::int)%6=0 THEN 1 ELSE 0 END AS absent
FROM edu."TimetableSlot" slot CROSS JOIN generate_series(0,12) d
WHERE slot."versionId"='demo-timetable'
  AND slot."dayOfWeek"=extract(isodow FROM current_date-d)::int+1
  AND (d<>0 OR slot."periodNo"<3);

INSERT INTO edu."ClassPeriodLog"(id,"timetableSlotId","schoolClassId","logDate","attendanceAbsentCount","conductRating","lessonTitle")
SELECT id,slot_id,class_id,log_date,absent,CASE WHEN absent=2 THEN 'KHÁ' ELSE 'TỐT' END,'Ôn tập và thực hành' FROM demo_logs
ON CONFLICT DO NOTHING;

INSERT INTO edu."ClassPeriodAbsence"(id,"logId","studentId",excused)
SELECT l.id||'-absence-'||p.n,l.id, (
  SELECT e."studentId" FROM directory.enrollment e WHERE e."schoolClassId"=l.class_id ORDER BY e."studentId"
  LIMIT 1 OFFSET (l.day_offset*3+p.n)%30
), (l.day_offset+p.n)%4<>0
FROM demo_logs l CROSS JOIN LATERAL generate_series(1,l.absent) p(n)
ON CONFLICT DO NOTHING;

INSERT INTO edu."ScoreEntry"(id,"studentId","assignmentId","academicTermId","scoreType",value)
SELECT a.id||'-score',a."studentId",a."assignmentId",a."academicTermId",'THUONG_XUYEN',a."averageValue"
FROM edu."SubjectTermAverage" a WHERE a.id LIKE 'demo-%' AND a."assignmentId" NOT LIKE 'demo-class-6-demo-mon-%'
ON CONFLICT DO NOTHING;

INSERT INTO public."DailyCheckin"(id,"memberId",day,streak)
SELECT 'demo-visit-'||s.id||'-'||n,m.id,(current_date-n)::text,1+n%3
FROM directory.student s JOIN public."MemberData" m ON m.id=s."memberId" CROSS JOIN generate_series(0,6) n
WHERE s.id LIKE 'demo-student-%' AND (split_part(s.id,'-',3)::int+n*7)%19 < 6+n%4
ON CONFLICT DO NOTHING;

INSERT INTO public."EmulationRecord"(id,"departmentId",points,reason,"recordedAt","createdById")
SELECT 'demo-emu-'||c.id,c."departmentId",60+right(c.id,1)::int*5,'Điểm thi đua tuần · Demo',now()-interval '2 days','demo-admin'
FROM directory.school_class c WHERE c.id LIKE 'demo-class-%' AND c."departmentId" IS NOT NULL
ON CONFLICT DO NOTHING;

UPDATE public."User" SET "mustChangePassword"=false WHERE id LIKE 'demo-student-%-account'
  AND split_part(id,'-',3)::int%7<>0;

INSERT INTO library."Inventory"(id,label,"createdBy")
VALUES ('demo-kiem-ke-01','Kiểm kê kho sách · Học kỳ I','demo-admin')
ON CONFLICT (id) DO NOTHING;

INSERT INTO library."InventoryItem"("inventoryId","copyId","expectedStatus","seenAt","seenBy")
SELECT 'demo-kiem-ke-01',id,status,
  CASE WHEN n<=38 THEN now()-interval '15 minutes' END,
  CASE WHEN n<=38 THEN 'demo-admin' END
FROM (
  SELECT id,status,row_number() OVER (ORDER BY "copyCode") AS n
  FROM library."LibraryBookCopy" WHERE status IN ('AVAILABLE','REFERENCE','DAMAGED')
) stock
ON CONFLICT DO NOTHING;

INSERT INTO public."Article"(id,kind,title,slug,summary,content,"coverUrl",published,"publishedAt","viewCount","authorId","updatedAt")
SELECT 'demo-public-'||slug,kind::public."ArticleKind",title,slug,summary,'<p>'||summary||'</p>',
  '/demo-covers/'||cover||'.svg',true,now()-age*interval '1 day',views,'demo-admin',now()
FROM (VALUES
  ('NEWS','Ngày hội đổi sách tại sân trường','demo-ngay-hoi-doi-sach','Mỗi lớp chuẩn bị một góc giới thiệu sách. Học sinh có thể mang sách đến trao đổi cùng các bạn.','book',1,327),
  ('NEWS','Góc xanh từ những vỏ chai tái chế','demo-goc-xanh','Chi đoàn 10A2 tái sử dụng chai nhựa để trồng cây tại hành lang khu A.','leaf',2,246),
  ('NEWS','Khai mạc giải thể thao học sinh','demo-giai-the-thao','Các chi đoàn thi đấu cầu lông và bóng chuyền trong tuần sinh hoạt tập thể.','ball',3,183),
  ('NEWS','Tuyên dương chi đoàn tiêu biểu','demo-chi-doan-tieu-bieu','Đoàn trường ghi nhận các tập thể tích cực tham gia hoạt động tháng.','star',4,156),
  ('NEWS','Trải nghiệm một ngày làm tình nguyện viên','demo-mot-ngay-tinh-nguyen','Học sinh cùng sắp xếp sách và hướng dẫn bạn đọc ở góc đọc cộng đồng.','heart',5,98),
  ('ANNOUNCEMENT','Mở đăng ký Ngày hội đổi sách','demo-mo-dang-ky-doi-sach','Các chi đoàn gửi danh sách đăng ký cho Đoàn trường trước thứ Sáu.','book',1,214),
  ('ANNOUNCEMENT','Lịch sinh hoạt chi đoàn tháng 12','demo-lich-sinh-hoat','Các lớp bố trí tiết sinh hoạt để tổng kết hoạt động trong tháng.','star',2,176),
  ('ANNOUNCEMENT','Nhận đăng ký đội tình nguyện cuối tuần','demo-doi-tinh-nguyen','Bí thư chi đoàn đăng ký đội hỗ trợ tại thư viện và sân sinh hoạt chung.','heart',3,124),
  ('PLAN','Kế hoạch Tuần lễ đọc sách','demo-ke-hoach-doc-sach','Kế hoạch gồm giới thiệu sách theo lớp và một phiên đổi sách toàn trường.','book',2,85),
  ('STORY','Một góc đọc sách cho các bạn lớp 10','demo-goc-doc-sach','Nhóm học sinh lớp 10A1 phân loại sách tặng và mở góc đọc vào giờ ra chơi.','leaf',4,71)
) articles(kind,title,slug,summary,cover,age,views)
ON CONFLICT (slug) DO UPDATE SET "publishedAt"=excluded."publishedAt";

WITH school_year AS (
  SELECT "startYear","week1Start"::date AS begins FROM public."SchoolYear" WHERE "startYear"=2026
  UNION ALL SELECT 2026,DATE '2026-09-05' WHERE NOT EXISTS (SELECT 1 FROM public."SchoolYear" WHERE "startYear"=2026)
)
INSERT INTO public."WeeklySchedule"(id,"startYear",week,published,"publishedAt","updatedAt")
SELECT 'demo-public-schedule', "startYear", GREATEST(1, LEAST(35, (current_date-begins)/7+1)),true,now(),now()
FROM school_year ON CONFLICT (id) DO UPDATE SET week=excluded.week;

INSERT INTO public."WeeklyScheduleItem"(id,"scheduleId",date,time,content,assignee,place,"sortOrder")
SELECT 'demo-public-schedule-'||n,s.id,(COALESCE(y."week1Start"::date,DATE '2026-09-05')+(s.week-1)*7+day_offset)::timestamp-interval '7 hours',
  time,content,assignee,place,n
FROM public."WeeklySchedule" s LEFT JOIN public."SchoolYear" y ON y."startYear"=s."startYear"
CROSS JOIN (VALUES
  (1,0,'07:00','Sinh hoạt dưới cờ','Đoàn trường','Sân trường'),
  (2,1,'15:30','Chuẩn bị Ngày hội đổi sách','Chi đoàn 10A1','Thư viện'),
  (3,2,'14:00','Tập huấn bí thư chi đoàn','Ban Chấp hành','Phòng hội đồng'),
  (4,3,'16:00','Chăm sóc công trình thanh niên','Chi đoàn 11A1','Khuôn viên trường'),
  (5,4,'08:00','Ngày hội đổi sách','Các chi đoàn','Sân sinh hoạt chung'),
  (6,5,'15:00','Giao lưu cầu lông','Ban thể thao','Nhà đa năng')
) items(n,day_offset,time,content,assignee,place)
WHERE s.id='demo-public-schedule' ON CONFLICT (id) DO UPDATE SET date=excluded.date;

INSERT INTO public."VolunteerRequest"(id,"departmentId",task,"startAt","endAt",location,hours,points,status,"requestedById","reviewedById","reviewedAt")
SELECT 'demo-public-volunteer-'||n,c."departmentId",task,
  (current_date+day_offset)::timestamp+interval '1 hour',
  (current_date+day_offset)::timestamp+interval '3 hours',location,2,3,
  (CASE WHEN day_offset<0 THEN 'COMPLETED' ELSE 'APPROVED' END)::public."VolunteerStatus",
  'demo-admin','demo-admin',now()
FROM (VALUES (1,1,'Phân loại sách tặng','Thư viện'),(2,2,'Chăm sóc bồn hoa','Sân trường'),
  (3,3,'Thu gom giấy tái chế','Khuôn viên khu A'),(4,-2,'Hỗ trợ góc đọc cộng đồng','Phòng sinh hoạt chung')) tasks(n,day_offset,task,location)
JOIN directory.school_class c ON c.id='demo-class-'||n WHERE c."departmentId" IS NOT NULL
ON CONFLICT (id) DO UPDATE SET "startAt"=excluded."startAt","endAt"=excluded."endAt";

COMMIT;
