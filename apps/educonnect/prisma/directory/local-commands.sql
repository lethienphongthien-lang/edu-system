-- Common roster operations used by both applications on the local directory.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF current_database() !~ '^edu_directory_local_' OR
     (inet_server_addr() IS NOT NULL AND inet_server_addr() NOT IN ('127.0.0.1', '::1')) OR
     to_regclass('directory.enrollment') IS NULL THEN
    RAISE EXCEPTION 'Cần cơ sở dữ liệu Danh bạ local đã chạy local-preview.sql';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION edu.gender_to_doan(g text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE upper(trim(g)) WHEN 'MALE' THEN 'Nam' WHEN 'FEMALE' THEN 'Nữ' WHEN 'OTHER' THEN 'Khác' END
$$;

CREATE OR REPLACE FUNCTION edu.gender_to_edu(g text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE lower(trim(g))
    WHEN 'nam' THEN 'MALE' WHEN 'nữ' THEN 'FEMALE' WHEN 'nu' THEN 'FEMALE' WHEN 'khác' THEN 'OTHER' WHEN 'khac' THEN 'OTHER'
  END
$$;

CREATE OR REPLACE FUNCTION directory.place_student(
  p_student text, p_class text, p_effective date, p_reason text, p_reference text, p_actor text
) RETURNS directory.enrollment LANGUAGE plpgsql AS $$
DECLARE
  target directory.school_class%ROWTYPE;
  school_year directory.academic_year%ROWTYPE;
  previous directory.enrollment%ROWTYPE;
  result directory.enrollment%ROWTYPE;
  target_year_id text;
  effective_on date := p_effective;
  today date := (now() AT TIME ZONE 'UTC')::date;
  capacity int := 45;
  configured_capacity jsonb;
BEGIN
  IF length(btrim(coalesce(p_reason, ''))) < 5 OR length(btrim(coalesce(p_reference, ''))) < 3 THEN
    RAISE EXCEPTION 'Nhập lý do và số quyết định/căn cứ xếp lớp';
  END IF;
  IF p_effective > today THEN
    RAISE EXCEPTION 'Ngày hiệu lực không hợp lệ hoặc ở tương lai';
  END IF;

  PERFORM 1 FROM directory.student WHERE id = p_student FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy học sinh'; END IF;
  SELECT * INTO target FROM directory.school_class WHERE id = p_class;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy lớp đích'; END IF;
  target_year_id := target."academicYearId";
  SELECT * INTO previous FROM directory.enrollment WHERE "studentId" = p_student AND "academicYearId" = target_year_id;
  PERFORM 1 FROM directory.school_class WHERE id IN (p_class, previous."schoolClassId") ORDER BY id FOR UPDATE;
  SELECT * INTO target FROM directory.school_class WHERE id = p_class;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy lớp đích'; END IF;
  IF target."academicYearId" <> target_year_id THEN RAISE EXCEPTION 'Lớp đã đổi năm học. Hãy tải lại và thử lại'; END IF;
  SELECT * INTO school_year FROM directory.academic_year WHERE id = target."academicYearId";
  IF p_effective IS NULL THEN
    IF previous.id IS NOT NULL THEN RAISE EXCEPTION 'Học sinh này đã được xếp lớp trong năm học này'; END IF;
    effective_on := least(greatest(today, school_year."startDate"::date), school_year."endDate"::date);
  END IF;
  IF NOT FOUND OR effective_on NOT BETWEEN school_year."startDate"::date AND school_year."endDate"::date THEN
    RAISE EXCEPTION 'Ngày hiệu lực nằm ngoài năm học';
  END IF;
  IF previous."schoolClassId" = p_class THEN RAISE EXCEPTION 'Học sinh đang ở lớp này'; END IF;
  IF effective_on < previous."currentClassSince"::date THEN RAISE EXCEPTION 'Ngày chuyển phải sau ngày bắt đầu học lớp hiện tại'; END IF;
  IF EXISTS (SELECT 1 FROM edu."YearEndResult" WHERE "studentId" = p_student AND "academicYearId" = target."academicYearId" AND "reviewStatus"::text = 'APPROVED') THEN
    RAISE EXCEPTION 'Kết quả năm học đã duyệt. Cần mở lại trước khi đổi lớp';
  END IF;

  SELECT policy::jsonb #> '{promotion,classCapacity}' INTO configured_capacity FROM edu."SchoolSetting" WHERE id = 'school';
  IF jsonb_typeof(configured_capacity) = 'number' AND configured_capacity::text ~ '^[0-9]{1,3}$'
     AND (configured_capacity::text)::int BETWEEN 1 AND 200 THEN
    capacity := (configured_capacity::text)::int;
  END IF;
  IF (SELECT count(*) FROM directory.enrollment WHERE "schoolClassId" = p_class) >= capacity THEN
    RAISE EXCEPTION 'Lớp đích đã đủ sĩ số';
  END IF;

  IF previous.id IS NULL THEN
    INSERT INTO directory.enrollment(id, "studentId", "schoolClassId", "academicYearId", "currentClassSince")
    VALUES (edu.new_id(), p_student, p_class, target."academicYearId", effective_on) RETURNING * INTO result;
  ELSE
    INSERT INTO edu."ClassTransfer"(id, "studentId", "academicYearId", "fromClassId", "toClassId", "fromDate", "effectiveAt", reason, "decisionReference", "actorEmail")
    VALUES (edu.new_id(), p_student, target."academicYearId", previous."schoolClassId", p_class, previous."currentClassSince", effective_on, p_reason, p_reference, p_actor);
    UPDATE directory.school_class SET "monitorStudentId" = NULL WHERE id = previous."schoolClassId" AND "monitorStudentId" = p_student;
    UPDATE directory.enrollment SET "schoolClassId" = p_class, "currentClassSince" = effective_on WHERE id = previous.id RETURNING * INTO result;
  END IF;
  INSERT INTO edu."ActivityLog"(id, "actorEmail", action, "targetType", "targetId", reason, "beforeData", "afterData")
  VALUES (edu.new_id(), p_actor, CASE WHEN previous.id IS NULL THEN 'enroll_student' ELSE 'transfer_student' END,
    'StudentClassEnrollment', result.id, p_reason || ' · ' || p_reference,
    CASE WHEN previous.id IS NOT NULL THEN to_jsonb(previous) END, to_jsonb(result));
  RETURN result;
END $$;

CREATE OR REPLACE FUNCTION directory.place_doan_member(p_member text, p_actor text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  member public."Member"%ROWTYPE;
  actor_name text;
  is_teacher boolean;
  student_id text;
  user_id text;
  target_class text;
  year_id text;
  ends_on date;
  current_class text;
  today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  SELECT username INTO actor_name FROM public."User" WHERE id = p_actor AND role::text = 'ADMIN' AND status::text = 'ACTIVE';
  IF NOT FOUND THEN RAISE EXCEPTION 'Chỉ quản trị viên Cổng Đoàn được xếp lớp'; END IF;
  SELECT * INTO member FROM public."Member" WHERE id = p_member;
  IF NOT FOUND OR member."deletedAt" IS NOT NULL OR member.status::text <> 'ACTIVE' THEN RETURN; END IF;
  SELECT "isTeacher" INTO is_teacher FROM public."Department" WHERE id = member."departmentId";
  SELECT id INTO student_id FROM directory.student WHERE "memberId" = p_member;
  IF is_teacher THEN
    IF student_id IS NOT NULL THEN RAISE EXCEPTION 'Học sinh không thể xếp vào chi đoàn giáo viên'; END IF;
    RETURN;
  END IF;

  SELECT c.id, y.id, y."endDate"::date INTO target_class, year_id, ends_on
    FROM directory.school_class c JOIN directory.academic_year y ON y.id = c."academicYearId"
    WHERE c."departmentId" = member."departmentId" AND y."schoolYear" = edu.cur_school_year();
  IF NOT FOUND THEN RAISE EXCEPTION 'Chi đoàn chưa có lớp trong năm học hiện hành'; END IF;
  PERFORM edu.require_doan_write('placement');

  IF student_id IS NULL THEN
    PERFORM edu.require_doan_write('profiles');
    SELECT id INTO user_id FROM edu."User" WHERE "accountId" = member."userId";
    IF user_id IS NULL THEN
      user_id := edu.new_id();
      INSERT INTO edu."User"(id, "accountId", email, roles, "updatedAt")
        VALUES (user_id, member."userId", lower(member.code) || '@' || coalesce((SELECT "emailDomain" FROM edu."SyncSetting" WHERE id = 1), 'doan.local'),
          ARRAY['STUDENT']::edu."Role"[], now());
    END IF;
    SELECT id INTO student_id FROM directory.student WHERE "userId" = user_id;
    IF student_id IS NULL THEN
      student_id := edu.new_id();
      INSERT INTO directory.student(id, "userId", "memberId", code, "fullName", dob, gender)
        VALUES (student_id, user_id, p_member, member.code, member."fullName", member."dateOfBirth", edu.gender_to_edu(member.gender));
    ELSE
      UPDATE directory.student SET "memberId" = p_member WHERE id = student_id AND "memberId" IS NULL;
      IF NOT FOUND THEN RAISE EXCEPTION 'Tài khoản đã liên kết với hồ sơ Đoàn khác'; END IF;
    END IF;
  END IF;

  SELECT "schoolClassId" INTO current_class FROM directory.enrollment WHERE "studentId" = student_id AND "academicYearId" = year_id;
  IF current_class IS DISTINCT FROM target_class THEN
    PERFORM directory.place_student(student_id, target_class, least(today, ends_on), 'Xếp lớp từ Cổng Đoàn', 'Cổng Đoàn', 'doan:' || actor_name);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION edu.sync_member_to_edu() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text; actor text;
BEGIN
  IF NOT edu.sync_on() THEN RETURN NEW; END IF;
  actor := nullif(current_setting('app.directory_doan_actor', true), '');
  prev := edu.syncing_begin();
  IF actor IS NOT NULL THEN
    IF TG_OP = 'INSERT' OR ROW(NEW."departmentId", NEW.status) IS DISTINCT FROM ROW(OLD."departmentId", OLD.status) THEN
      PERFORM directory.place_doan_member(NEW.id, actor);
    END IF;
  ELSE
    -- Existing administrative jobs keep their rollout behavior while they are migrated.
    BEGIN
      PERFORM edu.apply_member(NEW.id);
    EXCEPTION WHEN OTHERS THEN
      PERFORM edu.sync_issue('public.Member→edu', SQLERRM || ' [' || SQLSTATE || '] ' || NEW.id);
    END;
  END IF;
  PERFORM edu.syncing_end(prev);
  RETURN NEW;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS directory_primary_class_alias ON public."ClassData" ("departmentId") WHERE name IS NULL;
CREATE OR REPLACE FUNCTION directory.clear_class_copy() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text;
BEGIN
  IF NEW."departmentId" IS NULL THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM public."ClassData" WHERE "departmentId" = NEW."departmentId" AND name IS NULL)
    AND EXISTS (SELECT 1 FROM public."ClassData" WHERE "departmentId" = NEW."departmentId" AND name = NEW."className") THEN
    RAISE EXCEPTION 'Tên lớp trùng với lớp phụ của chi đoàn';
  END IF;
  prev := edu.syncing_begin();
  UPDATE public."DepartmentData" SET name = NULL WHERE id = NEW."departmentId" AND NOT "isTeacher" AND name IS NOT NULL;
  UPDATE public."ClassData" SET name = NULL WHERE "departmentId" = NEW."departmentId" AND name = NEW."className";
  PERFORM edu.syncing_end(prev);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS directory_clear_class_copy ON directory.school_class;
CREATE TRIGGER directory_clear_class_copy AFTER INSERT OR UPDATE OF "departmentId", "className" ON directory.school_class
  FOR EACH ROW EXECUTE FUNCTION directory.clear_class_copy();

CREATE OR REPLACE FUNCTION directory.ensure_doan_class_alias(p_department text, p_name text, p_grade int)
RETURNS SETOF public."Class" LANGUAGE plpgsql AS $$
DECLARE class_id text;
BEGIN
  PERFORM 1 FROM public."DepartmentData" WHERE id = p_department FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy chi đoàn'; END IF;
  SELECT id INTO class_id FROM public."Class" WHERE "departmentId" = p_department AND name = p_name;
  IF class_id IS NULL THEN
    class_id := edu.new_id();
    INSERT INTO public."Class"(id, name, grade, "departmentId", "updatedAt") VALUES (class_id, p_name, p_grade, p_department, now());
  END IF;
  RETURN QUERY SELECT * FROM public."Class" WHERE id = class_id;
END $$;
\ir local-roster.sql
COMMIT;
