-- Local review migration. Preserve table OIDs and every existing foreign key.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF current_database() !~ '^edu_directory_local_' OR
     (inet_server_addr() IS NOT NULL AND inet_server_addr() NOT IN ('127.0.0.1', '::1')) THEN
    RAISE EXCEPTION 'Danh bạ: chỉ áp dụng trên bản sao PostgreSQL local edu_directory_local_*';
  END IF;
  IF NOT edu.sync_on() THEN
    RAISE EXCEPTION 'Bản sao chưa bật liên kết dữ liệu hiện có';
  END IF;
  IF EXISTS (
    SELECT 1 FROM edu."Student" s JOIN public."Member" m ON m.id = s."memberId"
    WHERE s.code IS DISTINCT FROM m.code OR s."fullName" IS DISTINCT FROM m."fullName"
      OR s.dob IS DISTINCT FROM m."dateOfBirth"
      OR edu.gender_to_doan(s.gender) IS DISTINCT FROM edu.gender_to_doan(edu.gender_to_edu(m.gender))
  ) OR EXISTS (
    SELECT 1 FROM edu."SchoolClass" c JOIN public."Department" d ON d.id = c."departmentId"
    WHERE c."className" IS DISTINCT FROM d.name OR d."isTeacher"
  ) OR EXISTS (
    SELECT 1 FROM edu."SchoolClass" WHERE "departmentId" IS NOT NULL GROUP BY "departmentId" HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Học sinh hoặc lớp liên kết có dữ liệu lệch, cần đối soát trước khi chuyển';
  END IF;
END $$;

CREATE SCHEMA directory;
ALTER TABLE edu."AcademicYear" SET SCHEMA directory;
ALTER TABLE directory."AcademicYear" RENAME TO academic_year;
ALTER TABLE edu."Student" SET SCHEMA directory;
ALTER TABLE directory."Student" RENAME TO student;
ALTER TABLE edu."SchoolClass" SET SCHEMA directory;
ALTER TABLE directory."SchoolClass" RENAME TO school_class;
ALTER TABLE edu."StudentClassEnrollment" SET SCHEMA directory;
ALTER TABLE directory."StudentClassEnrollment" RENAME TO enrollment;

-- Automatically writable views for existing Prisma clients and legacy SQL.
CREATE VIEW edu."AcademicYear" AS SELECT * FROM directory.academic_year;
CREATE VIEW edu."Student" AS SELECT * FROM directory.student;
CREATE VIEW edu."SchoolClass" AS SELECT * FROM directory.school_class;
CREATE VIEW edu."StudentClassEnrollment" AS SELECT * FROM directory.enrollment;

ALTER TABLE public."Member" RENAME TO "MemberData";
ALTER TABLE public."Department" RENAME TO "DepartmentData";
ALTER TABLE public."Class" RENAME TO "ClassData";
ALTER TABLE public."MemberData" ALTER COLUMN code DROP NOT NULL, ALTER COLUMN "fullName" DROP NOT NULL;
ALTER TABLE public."DepartmentData" ALTER COLUMN name DROP NOT NULL;
ALTER TABLE public."ClassData" ALTER COLUMN name DROP NOT NULL;

-- Keep labels for chi đoàn giáo viên, historical/unlinked members and Doan-only subgroups.
-- For the primary school class, a NULL name means derive it from the shared class.
CREATE VIEW public."Department" AS
SELECT d.id, coalesce((
  SELECT c."className" FROM directory.school_class c JOIN directory.academic_year y ON y.id = c."academicYearId"
  WHERE c."departmentId" = d.id AND NOT d."isTeacher" ORDER BY y."startDate" DESC LIMIT 1
), d.name) AS name, d.description, d."secretaryId", d."createdAt",
       d."updatedAt", d."graduatedAt", d."startYear", d."isTeacher", d."accountId", d."presidentId", d."deletedAt"
FROM public."DepartmentData" d;

CREATE VIEW public."Class" AS
SELECT c.id, coalesce(c.name, (SELECT d.name FROM public."Department" d WHERE d.id = c."departmentId")) AS name,
       c.grade, c."departmentId", c."createdAt", c."updatedAt"
FROM public."ClassData" c;

CREATE VIEW public."Member" AS
SELECT m.id, coalesce((SELECT s.code FROM directory.student s WHERE s."memberId" = m.id), m.code) AS code, m."userId",
       coalesce((SELECT s."fullName" FROM directory.student s WHERE s."memberId" = m.id), m."fullName") AS "fullName",
       coalesce((SELECT edu.gender_to_doan(s.gender) FROM directory.student s WHERE s."memberId" = m.id), m.gender) AS gender,
       coalesce((SELECT s.dob FROM directory.student s WHERE s."memberId" = m.id), m."dateOfBirth") AS "dateOfBirth",
       m."joinedAt", m.cohort, m.status, m."classId", m."departmentId", m."avatarUrl", m."avatarPublicId",
       m."qrToken", m."totalPoints", m."volunteerMinutes", m."createdAt", m."updatedAt", m."isDoanVien",
       m."deletedAt", m."deletedFromStatus"
FROM public."MemberData" m;

ALTER VIEW public."Department" ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN "isTeacher" SET DEFAULT false;
ALTER VIEW public."Class" ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP;
ALTER VIEW public."Member" ALTER COLUMN status SET DEFAULT 'ACTIVE'::public."MemberStatus",
  ALTER COLUMN "totalPoints" SET DEFAULT 0, ALTER COLUMN "volunteerMinutes" SET DEFAULT 0,
  ALTER COLUMN "createdAt" SET DEFAULT CURRENT_TIMESTAMP, ALTER COLUMN "isDoanVien" SET DEFAULT true;

CREATE FUNCTION directory.write_member() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE linked_id text; internal_write boolean := coalesce(current_setting('app.syncing', true), '') = '1';
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public."MemberData" WHERE id = OLD.id;
    RETURN OLD;
  END IF;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public."MemberData" SELECT (jsonb_populate_record(NULL::public."MemberData", to_jsonb(NEW))).*;
  ELSE
    SELECT id INTO linked_id FROM directory.student WHERE "memberId" = OLD.id FOR UPDATE;
    IF ROW(NEW.code, NEW."fullName", NEW.gender, NEW."dateOfBirth")
       IS DISTINCT FROM ROW(OLD.code, OLD."fullName", OLD.gender, OLD."dateOfBirth") AND NOT internal_write THEN
      PERFORM edu.require_doan_write('profiles');
      IF linked_id IS NOT NULL THEN
        UPDATE directory.student SET
          code = CASE WHEN NEW.code IS DISTINCT FROM OLD.code THEN NEW.code ELSE code END,
          "fullName" = CASE WHEN NEW."fullName" IS DISTINCT FROM OLD."fullName" THEN NEW."fullName" ELSE "fullName" END,
          gender = CASE WHEN NEW.gender IS DISTINCT FROM OLD.gender THEN edu.gender_to_edu(NEW.gender) ELSE gender END,
          dob = CASE WHEN NEW."dateOfBirth" IS DISTINCT FROM OLD."dateOfBirth" THEN NEW."dateOfBirth" ELSE dob END
          WHERE id = linked_id;
      END IF;
    END IF;
    UPDATE public."MemberData" m SET
      code = CASE WHEN linked_id IS NULL AND NEW.code IS DISTINCT FROM OLD.code THEN NEW.code ELSE m.code END,
      "fullName" = CASE WHEN linked_id IS NULL AND NEW."fullName" IS DISTINCT FROM OLD."fullName" THEN NEW."fullName" ELSE m."fullName" END,
      gender = CASE WHEN linked_id IS NULL AND NEW.gender IS DISTINCT FROM OLD.gender THEN NEW.gender ELSE m.gender END,
      "dateOfBirth" = CASE WHEN linked_id IS NULL AND NEW."dateOfBirth" IS DISTINCT FROM OLD."dateOfBirth" THEN NEW."dateOfBirth" ELSE m."dateOfBirth" END,
      "userId" = CASE WHEN NEW."userId" IS DISTINCT FROM OLD."userId" THEN NEW."userId" ELSE m."userId" END,
      "joinedAt" = CASE WHEN NEW."joinedAt" IS DISTINCT FROM OLD."joinedAt" THEN NEW."joinedAt" ELSE m."joinedAt" END,
      cohort = CASE WHEN NEW.cohort IS DISTINCT FROM OLD.cohort THEN NEW.cohort ELSE m.cohort END,
      status = CASE WHEN NEW.status IS DISTINCT FROM OLD.status THEN NEW.status ELSE m.status END,
      "classId" = CASE WHEN NEW."classId" IS DISTINCT FROM OLD."classId" THEN NEW."classId" ELSE m."classId" END,
      "departmentId" = CASE WHEN NEW."departmentId" IS DISTINCT FROM OLD."departmentId" THEN NEW."departmentId" ELSE m."departmentId" END,
      "avatarUrl" = CASE WHEN NEW."avatarUrl" IS DISTINCT FROM OLD."avatarUrl" THEN NEW."avatarUrl" ELSE m."avatarUrl" END,
      "avatarPublicId" = CASE WHEN NEW."avatarPublicId" IS DISTINCT FROM OLD."avatarPublicId" THEN NEW."avatarPublicId" ELSE m."avatarPublicId" END,
      "qrToken" = CASE WHEN NEW."qrToken" IS DISTINCT FROM OLD."qrToken" THEN NEW."qrToken" ELSE m."qrToken" END,
      "totalPoints" = m."totalPoints" + (NEW."totalPoints" - OLD."totalPoints"),
      "volunteerMinutes" = m."volunteerMinutes" + (NEW."volunteerMinutes" - OLD."volunteerMinutes"),
      "updatedAt" = NEW."updatedAt",
      "isDoanVien" = CASE WHEN NEW."isDoanVien" IS DISTINCT FROM OLD."isDoanVien" THEN NEW."isDoanVien" ELSE m."isDoanVien" END,
      "deletedAt" = CASE WHEN NEW."deletedAt" IS DISTINCT FROM OLD."deletedAt" THEN NEW."deletedAt" ELSE m."deletedAt" END,
      "deletedFromStatus" = CASE WHEN NEW."deletedFromStatus" IS DISTINCT FROM OLD."deletedFromStatus" THEN NEW."deletedFromStatus" ELSE m."deletedFromStatus" END
    WHERE m.id = OLD.id;
  END IF;
  SELECT * INTO NEW FROM public."Member" WHERE id = NEW.id;
  RETURN NEW;
END $$;

CREATE FUNCTION directory.write_department() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE linked_id text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public."DepartmentData" WHERE id = OLD.id;
    RETURN OLD;
  END IF;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public."DepartmentData" SELECT (jsonb_populate_record(NULL::public."DepartmentData", to_jsonb(NEW))).*;
  ELSE
    IF NOT OLD."isTeacher" AND NEW.name IS DISTINCT FROM OLD.name THEN
      PERFORM edu.require_doan_write('classes');
      SELECT c.id INTO linked_id FROM directory.school_class c JOIN directory.academic_year y ON y.id = c."academicYearId"
        WHERE c."departmentId" = OLD.id ORDER BY y."startDate" DESC LIMIT 1 FOR UPDATE OF c;
      IF linked_id IS NOT NULL THEN
        UPDATE directory.school_class SET "className" = NEW.name WHERE id = linked_id;
      END IF;
    END IF;
    UPDATE public."DepartmentData" d SET
      name = CASE WHEN linked_id IS NULL AND NEW.name IS DISTINCT FROM OLD.name THEN NEW.name ELSE d.name END,
      description = CASE WHEN NEW.description IS DISTINCT FROM OLD.description THEN NEW.description ELSE d.description END,
      "secretaryId" = CASE WHEN NEW."secretaryId" IS DISTINCT FROM OLD."secretaryId" THEN NEW."secretaryId" ELSE d."secretaryId" END,
      "updatedAt" = NEW."updatedAt",
      "graduatedAt" = CASE WHEN NEW."graduatedAt" IS DISTINCT FROM OLD."graduatedAt" THEN NEW."graduatedAt" ELSE d."graduatedAt" END,
      "startYear" = CASE WHEN NEW."startYear" IS DISTINCT FROM OLD."startYear" THEN NEW."startYear" ELSE d."startYear" END,
      "accountId" = CASE WHEN NEW."accountId" IS DISTINCT FROM OLD."accountId" THEN NEW."accountId" ELSE d."accountId" END,
      "presidentId" = CASE WHEN NEW."presidentId" IS DISTINCT FROM OLD."presidentId" THEN NEW."presidentId" ELSE d."presidentId" END,
      "deletedAt" = CASE WHEN NEW."deletedAt" IS DISTINCT FROM OLD."deletedAt" THEN NEW."deletedAt" ELSE d."deletedAt" END
    WHERE d.id = OLD.id;
  END IF;
  SELECT * INTO NEW FROM public."Department" WHERE id = NEW.id;
  RETURN NEW;
END $$;

CREATE FUNCTION directory.write_class_alias() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE label text; canonical_label text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public."ClassData" WHERE id = OLD.id;
    RETURN OLD;
  END IF;
  SELECT c."className" INTO canonical_label FROM directory.school_class c JOIN directory.academic_year y ON y.id = c."academicYearId"
    WHERE c."departmentId" = NEW."departmentId" ORDER BY y."startDate" DESC LIMIT 1;
  label := NULLIF(NEW.name, canonical_label);
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public."ClassData" (id, name, grade, "departmentId", "createdAt", "updatedAt")
    VALUES (NEW.id, label, NEW.grade, NEW."departmentId", NEW."createdAt", NEW."updatedAt");
  ELSE
    UPDATE public."ClassData" SET name = label, grade = NEW.grade, "departmentId" = NEW."departmentId", "updatedAt" = NEW."updatedAt"
    WHERE id = OLD.id;
  END IF;
  SELECT * INTO NEW FROM public."Class" WHERE id = NEW.id;
  RETURN NEW;
END $$;

CREATE TRIGGER directory_member_write INSTEAD OF INSERT OR UPDATE OR DELETE ON public."Member"
  FOR EACH ROW EXECUTE FUNCTION directory.write_member();
CREATE TRIGGER directory_department_write INSTEAD OF INSERT OR UPDATE OR DELETE ON public."Department"
  FOR EACH ROW EXECUTE FUNCTION directory.write_department();
CREATE TRIGGER directory_class_write INSTEAD OF INSERT OR UPDATE OR DELETE ON public."Class"
  FOR EACH ROW EXECUTE FUNCTION directory.write_class_alias();

-- Keep legacy provisioning of a chi đoàn and its Doan-only records, with no copied class name after linking.
CREATE OR REPLACE FUNCTION edu.sync_class_to_khkt() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text; cur int := edu.cur_school_year(); year_number int; grade int; cohort int; department_id text;
BEGIN
  IF NOT edu.sync_on() OR NEW."departmentId" IS NOT NULL THEN RETURN NEW; END IF;
  SELECT "schoolYear" INTO year_number FROM directory.academic_year WHERE id = NEW."academicYearId";
  IF year_number IS DISTINCT FROM cur THEN RETURN NEW; END IF;
  SELECT substring("gradeName" FROM '(\d+)')::int INTO grade FROM edu."GradeLevel" WHERE id = NEW."gradeLevelId";
  IF grade IS NULL OR grade NOT BETWEEN 10 AND 12 THEN RETURN NEW; END IF;
  cohort := cur - (grade - 10);
  prev := edu.syncing_begin();
  SELECT d.id INTO department_id FROM public."Department" d
    WHERE d.name = NEW."className" AND d."startYear" = cohort AND NOT d."isTeacher"
      AND NOT EXISTS (SELECT 1 FROM directory.school_class c WHERE c."departmentId" = d.id);
  IF department_id IS NULL THEN
    department_id := edu.new_id();
    INSERT INTO public."Department"(id, name, "startYear", "updatedAt")
      VALUES (department_id, NEW."className", cohort, now());
    INSERT INTO public."Class" (id, name, grade, "departmentId", "updatedAt")
      VALUES (edu.new_id(), NEW."className", grade, department_id, now());
  END IF;
  NEW."departmentId" := department_id;
  PERFORM edu.syncing_end(prev);
  RETURN NEW;
END $$;

DROP TRIGGER sync_student_to_khkt ON directory.student;

CREATE FUNCTION directory.clear_member_copy() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text; prior_code text;
BEGIN
  IF NEW."memberId" IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW."memberId" IS NOT DISTINCT FROM OLD."memberId" THEN prior_code := OLD.code; END IF;
  prev := edu.syncing_begin();
  UPDATE public."MemberData" SET code = CASE WHEN NEW.code IS NULL THEN coalesce(code, prior_code) ELSE NULL END,
    "fullName" = NULL, gender = NULL, "dateOfBirth" = NULL WHERE id = NEW."memberId";
  PERFORM edu.syncing_end(prev);
  RETURN NEW;
END $$;

CREATE FUNCTION directory.clear_class_copy() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text;
BEGIN
  IF NEW."departmentId" IS NULL THEN RETURN NEW; END IF;
  prev := edu.syncing_begin();
  UPDATE public."DepartmentData" SET name = NULL WHERE id = NEW."departmentId" AND NOT "isTeacher";
  UPDATE public."ClassData" SET name = NULL WHERE "departmentId" = NEW."departmentId" AND name = NEW."className";
  PERFORM edu.syncing_end(prev);
  RETURN NEW;
END $$;

CREATE FUNCTION directory.keep_unlinked_history() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text;
BEGIN
  prev := edu.syncing_begin();
  IF TG_TABLE_NAME = 'student' THEN
    IF TG_OP = 'DELETE' OR OLD."memberId" IS DISTINCT FROM NEW."memberId" THEN
      UPDATE public."MemberData" SET code = coalesce(OLD.code, code), "fullName" = OLD."fullName",
        gender = edu.gender_to_doan(OLD.gender), "dateOfBirth" = OLD.dob WHERE id = OLD."memberId";
    END IF;
  ELSE
    IF TG_OP = 'DELETE' OR OLD."departmentId" IS DISTINCT FROM NEW."departmentId" THEN
      UPDATE public."DepartmentData" SET name = OLD."className" WHERE id = OLD."departmentId";
      UPDATE public."ClassData" SET name = OLD."className" WHERE "departmentId" = OLD."departmentId" AND name IS NULL;
    END IF;
  END IF;
  PERFORM edu.syncing_end(prev);
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;

-- Clear copies for existing links; app-specific identity keys and historical foreign keys stay intact.
SELECT edu.syncing_begin();
UPDATE public."MemberData" m SET code = CASE WHEN s.code IS NULL THEN m.code ELSE NULL END,
  "fullName" = NULL, gender = NULL, "dateOfBirth" = NULL FROM directory.student s WHERE s."memberId" = m.id;
UPDATE public."DepartmentData" d SET name = NULL FROM directory.school_class c WHERE c."departmentId" = d.id;
UPDATE public."ClassData" a SET name = NULL FROM directory.school_class c
  WHERE c."departmentId" = a."departmentId" AND c."className" = a.name;
SELECT edu.syncing_end('');

CREATE TRIGGER directory_clear_member_copy AFTER INSERT OR UPDATE OF "memberId", code ON directory.student
  FOR EACH ROW EXECUTE FUNCTION directory.clear_member_copy();
CREATE TRIGGER directory_clear_class_copy AFTER INSERT OR UPDATE OF "departmentId" ON directory.school_class
  FOR EACH ROW EXECUTE FUNCTION directory.clear_class_copy();
CREATE TRIGGER directory_keep_member_history AFTER UPDATE OF "memberId" OR DELETE ON directory.student
  FOR EACH ROW EXECUTE FUNCTION directory.keep_unlinked_history();
CREATE TRIGGER directory_keep_department_history AFTER UPDATE OF "departmentId" OR DELETE ON directory.school_class
  FOR EACH ROW EXECUTE FUNCTION directory.keep_unlinked_history();

COMMIT;
