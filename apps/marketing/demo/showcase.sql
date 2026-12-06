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

COMMIT;
