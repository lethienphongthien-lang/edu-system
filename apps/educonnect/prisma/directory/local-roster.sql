-- Current school rosters live in directory.enrollment; Doan's member IDs keep their history.
\set ON_ERROR_STOP on
DO $$
BEGIN
  IF current_database() !~ '^edu_directory_local_' OR
     (inet_server_addr() IS NOT NULL AND inet_server_addr() NOT IN ('127.0.0.1', '::1')) OR
     to_regprocedure('directory.place_student(text,text,date,text,text,text)') IS NULL THEN
    RAISE EXCEPTION 'Cần cơ sở dữ liệu Danh bạ local đã chạy local-commands.sql';
  END IF;
END $$;

ALTER TABLE public."MemberData" ALTER COLUMN "departmentId" DROP NOT NULL, ALTER COLUMN "classId" DROP NOT NULL;
CREATE TABLE IF NOT EXISTS directory.enrollment_withdrawal (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id text NOT NULL,
  school_class_id text NOT NULL,
  academic_year_id text NOT NULL,
  school_year integer NOT NULL,
  department_id text NOT NULL,
  doan_class_id text NOT NULL,
  withdrawn_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_by_transaction xid8 NOT NULL DEFAULT pg_current_xact_id(),
  removed_with_profile boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS enrollment_withdrawal_student ON directory.enrollment_withdrawal(student_id, school_year DESC, id DESC);

-- Import withdrawals recorded by the earlier local preview before removing its member flag.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_attribute WHERE attrelid = 'public."MemberData"'::regclass
      AND attname = 'directoryUnenrolledBy' AND NOT attisdropped
  ) THEN
    INSERT INTO directory.enrollment_withdrawal(student_id, school_class_id, academic_year_id, school_year,
      department_id, doan_class_id, withdrawn_at, withdrawn_by_transaction)
    SELECT s.id, c.id, y.id, y."schoolYear", m."departmentId", m."classId", m."updatedAt" AT TIME ZONE 'UTC', m."directoryUnenrolledBy"
    FROM public."MemberData" m JOIN directory.student s ON s."memberId" = m.id
    JOIN directory.school_class c ON c."departmentId" = m."departmentId"
    JOIN directory.academic_year y ON y.id = c."academicYearId"
    WHERE m."directoryUnenrolledBy" IS NOT NULL AND m."classId" IS NOT NULL
      AND y."schoolYear" = edu.cur_school_year()
      AND NOT EXISTS (SELECT 1 FROM directory.enrollment e WHERE e."studentId" = s.id AND e."academicYearId" = y.id);

    PERFORM edu.syncing_begin();
    UPDATE public."MemberData" m SET status = 'ACTIVE'
    WHERE m."directoryUnenrolledBy" IS NOT NULL AND m.status = 'TRANSFERRED' AND m."deletedAt" IS NULL
      AND EXISTS (SELECT 1 FROM directory.student s JOIN directory.enrollment_withdrawal w ON w.student_id = s.id
        WHERE s."memberId" = m.id AND w.withdrawn_by_transaction = m."directoryUnenrolledBy");
    PERFORM edu.syncing_end('');
    ALTER TABLE public."MemberData" DROP COLUMN "directoryUnenrolledBy";
  END IF;
END $$;

CREATE OR REPLACE VIEW directory.current_doan_roster AS
SELECT s."memberId" AS member_id, c."departmentId" AS department_id, e."schoolClassId" AS school_class_id
FROM directory.enrollment e
JOIN directory.student s ON s.id = e."studentId"
JOIN directory.school_class c ON c.id = e."schoolClassId"
JOIN directory.academic_year y ON y.id = e."academicYearId"
WHERE y."schoolYear" = edu.cur_school_year() AND s."memberId" IS NOT NULL AND c."departmentId" IS NOT NULL;

CREATE OR REPLACE FUNCTION directory.roster_assignment(p_student text)
RETURNS TABLE (department_id text, doan_class_id text, withdrawn boolean)
LANGUAGE sql STABLE AS $$
  SELECT p.department_id, p.doan_class_id, p.withdrawn
  FROM (
    SELECT c."departmentId" AS department_id, alias.id AS doan_class_id,
      false AS withdrawn, y."schoolYear" AS school_year, 0::bigint AS event_id
    FROM directory.enrollment e
    JOIN directory.school_class c ON c.id = e."schoolClassId"
    JOIN directory.academic_year y ON y.id = e."academicYearId"
    JOIN LATERAL (
      SELECT a.id FROM public."ClassData" a WHERE a."departmentId" = c."departmentId"
      ORDER BY (a.name IS NULL OR a.name = c."className") DESC, a."createdAt", a.id LIMIT 1
    ) alias ON true
    WHERE e."studentId" = p_student AND c."departmentId" IS NOT NULL
    UNION ALL
    SELECT w.department_id, w.doan_class_id, NOT w.removed_with_profile, w.school_year, w.id
    FROM directory.enrollment_withdrawal w
    WHERE w.student_id = p_student
  ) p
  WHERE p.school_year <= edu.cur_school_year() AND p.doan_class_id IS NOT NULL
  ORDER BY p.school_year DESC, (p.event_id = 0) DESC, p.event_id DESC
  LIMIT 1
$$;

-- Keep the original column types and order for existing Prisma clients. A previously
-- withdrawn pupil can still be opened by ID, with the last placement available to history.
CREATE OR REPLACE VIEW public."Member" AS
SELECT m.id, coalesce(s.code, m.code) AS code, m."userId",
       coalesce(s."fullName", m."fullName") AS "fullName",
       CASE WHEN s.id IS NULL THEN m.gender ELSE edu.gender_to_doan(s.gender) END AS gender,
       CASE WHEN s.id IS NULL THEN m."dateOfBirth" ELSE s.dob END AS "dateOfBirth",
       m."joinedAt", m.cohort,
       CASE WHEN m.status = 'ACTIVE' AND r.withdrawn
         THEN 'TRANSFERRED'::public."MemberStatus" ELSE m.status END AS status,
       coalesce(r.doan_class_id, m."classId") AS "classId",
       coalesce(r.department_id, m."departmentId") AS "departmentId",
       m."avatarUrl", m."avatarPublicId", m."qrToken", m."totalPoints", m."volunteerMinutes", m."createdAt",
       m."updatedAt", m."isDoanVien", m."deletedAt", m."deletedFromStatus"
FROM public."MemberData" m LEFT JOIN directory.student s ON s."memberId" = m.id
LEFT JOIN LATERAL directory.roster_assignment(s.id) r ON true;

CREATE OR REPLACE FUNCTION directory.release_offices(p_member text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE account text;
BEGIN
  SELECT "userId" INTO account FROM public."MemberData" WHERE id = p_member;
  UPDATE public."Department" SET "secretaryId" = NULL, "updatedAt" = now() WHERE "secretaryId" = account;
  UPDATE public."Department" SET "presidentId" = NULL, "updatedAt" = now() WHERE "presidentId" = account;
  DELETE FROM public."DepartmentMonitor" WHERE "userId" = account;
  UPDATE public."User" SET role = 'MEMBER', "updatedAt" = now() WHERE id = account AND role IN ('SECRETARY', 'MONITOR');
  UPDATE directory.school_class c SET "monitorStudentId" = NULL
    FROM directory.student s, directory.academic_year y
    WHERE s."memberId" = p_member AND c."monitorStudentId" = s.id AND y.id = c."academicYearId"
      AND y."schoolYear" = edu.cur_school_year();
END $$;

-- Changes in the physical legacy keys go through here only for independently managed members.
CREATE OR REPLACE FUNCTION public.clear_departed_class_offices() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW."departmentId" IS NOT NULL AND NEW."departmentId" IS DISTINCT FROM OLD."departmentId")
     OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'ACTIVE') THEN
    PERFORM directory.release_offices(NEW.id);
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sync_clear_departed_officer ON public."MemberData";
DROP TRIGGER IF EXISTS clear_departed_class_offices ON public."MemberData";
CREATE TRIGGER clear_departed_class_offices AFTER UPDATE OF "departmentId", status ON public."MemberData"
  FOR EACH ROW EXECUTE FUNCTION public.clear_departed_class_offices();

CREATE OR REPLACE FUNCTION directory.clear_member_placement(p_member text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public."MemberData" SET "departmentId" = NULL, "classId" = NULL
    WHERE id = p_member AND ("departmentId" IS NOT NULL OR "classId" IS NOT NULL)
      AND EXISTS (SELECT 1 FROM directory.student s CROSS JOIN LATERAL directory.roster_assignment(s.id) WHERE s."memberId" = p_member);
END $$;

CREATE OR REPLACE FUNCTION directory.attach_doan_profile(p_student text, p_department text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE student directory.student%ROWTYPE; account public."User"%ROWTYPE; legacy_id text;
BEGIN
  SELECT * INTO student FROM directory.student WHERE id = p_student FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  PERFORM edu.ensure_class(p_department);
  IF student."memberId" IS NOT NULL THEN RETURN student."memberId"; END IF;
  SELECT a.* INTO account FROM public."User" a JOIN edu."User" u ON u."accountId" = a.id WHERE u.id = student."userId";
  IF NOT FOUND OR account.role NOT IN ('EXTERNAL', 'MEMBER', 'SECRETARY', 'MONITOR') THEN RETURN NULL; END IF;
  SELECT id INTO legacy_id FROM public."MemberData" WHERE "userId" = account.id;
  IF legacy_id IS NULL THEN
    legacy_id := edu.new_id();
    INSERT INTO public."MemberData"(id, code, "userId", "qrToken", "isDoanVien", "updatedAt")
      VALUES (legacy_id, CASE WHEN student.code IS NULL THEN account.username END, account.id, edu.new_id(), false, now());
  END IF;
  IF account.role = 'EXTERNAL' THEN UPDATE public."User" SET role = 'MEMBER', "updatedAt" = now() WHERE id = account.id; END IF;
  UPDATE directory.student SET "memberId" = legacy_id WHERE id = p_student;
  RETURN legacy_id;
END $$;

CREATE OR REPLACE FUNCTION directory.update_offices_after_placement(p_member text, p_from text, p_to text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE offices jsonb;
BEGIN
  IF p_member IS NULL OR p_from IS NULL OR p_from IS NOT DISTINCT FROM p_to THEN RETURN; END IF;
  offices := edu.officer_snapshot(p_member);
  PERFORM directory.release_offices(p_member);
  IF p_to IS NOT NULL THEN PERFORM edu.officer_restore(p_member, offices, p_to); END IF;
END $$;

-- This trigger provisions app-specific profiles and offices. Placement itself is computed by the view.
CREATE OR REPLACE FUNCTION directory.on_enrollment_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE student_id text; old_department text; new_department text; member_id text; prev text; active_year int;
BEGIN
  IF TG_OP = 'DELETE' THEN
    student_id := OLD."studentId";
    SELECT y."schoolYear", c."departmentId" INTO active_year, old_department
      FROM directory.academic_year y JOIN directory.school_class c ON c."academicYearId" = y.id WHERE c.id = OLD."schoolClassId";
    IF old_department IS NOT NULL THEN
      INSERT INTO directory.enrollment_withdrawal(student_id, school_class_id, academic_year_id, school_year, department_id, doan_class_id)
        SELECT student_id, OLD."schoolClassId", OLD."academicYearId", active_year, old_department, edu.primary_class(old_department)
        WHERE active_year IS NOT NULL AND edu.primary_class(old_department) IS NOT NULL;
    END IF;
  ELSE
    student_id := NEW."studentId";
    SELECT y."schoolYear", c."departmentId" INTO active_year, new_department
      FROM directory.academic_year y JOIN directory.school_class c ON c."academicYearId" = y.id WHERE c.id = NEW."schoolClassId";
    -- An enrollment can refer to an existing chapter even with lifecycle integration paused.
    -- Its compatibility Class ID must still resolve through the read view.
    IF new_department IS NOT NULL AND edu.primary_class(new_department) IS NULL THEN
      PERFORM directory.ensure_doan_class_alias(new_department,
        (SELECT "className" FROM directory.school_class WHERE id = NEW."schoolClassId"), NULL);
    END IF;
    IF TG_OP = 'UPDATE' THEN
      SELECT "departmentId" INTO old_department FROM directory.school_class WHERE id = OLD."schoolClassId";
    ELSE
      SELECT c."departmentId" INTO old_department FROM directory.enrollment e
        JOIN directory.school_class c ON c.id = e."schoolClassId" JOIN directory.academic_year y ON y.id = e."academicYearId"
        WHERE e."studentId" = student_id AND y."schoolYear" < active_year AND c."departmentId" IS NOT NULL
        ORDER BY y."schoolYear" DESC LIMIT 1;
      IF old_department IS NULL THEN
        SELECT m."departmentId" INTO old_department FROM public."MemberData" m JOIN directory.student s ON s."memberId" = m.id WHERE s.id = student_id;
      END IF;
    END IF;
  END IF;
  IF NOT edu.sync_on() OR active_year IS DISTINCT FROM edu.cur_school_year() THEN RETURN NULL; END IF;
  prev := edu.syncing_begin();
  IF new_department IS NOT NULL THEN
    member_id := directory.attach_doan_profile(student_id, new_department);
  ELSE
    SELECT "memberId" INTO member_id FROM directory.student WHERE id = student_id;
  END IF;
  PERFORM directory.update_offices_after_placement(member_id, old_department, new_department);
  PERFORM directory.clear_member_placement(member_id);
  PERFORM edu.syncing_end(prev);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS directory_refresh_doan_enrollment_status ON directory.enrollment;
DROP TRIGGER IF EXISTS sync_enrollment_to_khkt ON directory.enrollment;
DROP TRIGGER IF EXISTS directory_enrollment_lifecycle ON directory.enrollment;
CREATE TRIGGER directory_enrollment_lifecycle AFTER INSERT OR UPDATE OF "schoolClassId" OR DELETE ON directory.enrollment
  FOR EACH ROW EXECUTE FUNCTION directory.on_enrollment_change();

CREATE OR REPLACE FUNCTION edu.soft_delete_member(mid text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE directory.enrollment_withdrawal SET removed_with_profile = true
  WHERE student_id IN (SELECT id FROM directory.student WHERE "memberId" = mid)
    AND withdrawn_by_transaction = pg_current_xact_id();
  UPDATE public."MemberData" SET "deletedFromStatus" = status, "deletedAt" = now(),
    status = CASE WHEN status = 'ACTIVE' THEN 'TRANSFERRED' ELSE status END, "updatedAt" = now()
    WHERE id = mid AND "deletedAt" IS NULL;
END $$;

CREATE OR REPLACE FUNCTION directory.keep_member_position_on_unlink() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text; recorded record;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD."memberId" IS NOT DISTINCT FROM NEW."memberId" THEN RETURN NULL; END IF;
  IF OLD."memberId" IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO recorded FROM directory.roster_assignment(OLD.id);
  IF FOUND THEN
    prev := edu.syncing_begin();
    UPDATE public."MemberData" SET "departmentId" = recorded.department_id, "classId" = recorded.doan_class_id
    WHERE id = OLD."memberId";
    PERFORM edu.syncing_end(prev);
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS directory_keep_member_position ON directory.student;
CREATE TRIGGER directory_keep_member_position AFTER UPDATE OF "memberId" OR DELETE ON directory.student
  FOR EACH ROW EXECUTE FUNCTION directory.keep_member_position_on_unlink();

-- Existing Doan forms submit a department ID. Interpret a change as a write to the school enrollment,
-- then pass the old compatibility values to the next INSTEAD OF trigger so it only writes Doan fields.
CREATE OR REPLACE FUNCTION directory.route_member_placement() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE student_id text; target text; target_end date; actor text;
BEGIN
  IF NOT edu.sync_on() OR NEW."departmentId" IS NOT DISTINCT FROM OLD."departmentId" THEN RETURN NEW; END IF;
  SELECT id INTO student_id FROM directory.student WHERE "memberId" = OLD.id;
  IF student_id IS NULL THEN RETURN NEW; END IF;
  PERFORM edu.require_doan_write('placement');
  SELECT c.id, y."endDate"::date INTO target, target_end FROM directory.school_class c
    JOIN directory.academic_year y ON y.id = c."academicYearId"
    WHERE c."departmentId" = NEW."departmentId" AND y."schoolYear" = edu.cur_school_year();
  IF NOT FOUND THEN RAISE EXCEPTION 'Chi đoàn chưa có lớp trong năm học hiện hành'; END IF;
  SELECT username INTO actor FROM public."User" WHERE id = nullif(current_setting('app.directory_doan_actor', true), '');
  PERFORM directory.place_student(student_id, target, least((now() AT TIME ZONE 'UTC')::date, target_end),
    'Chuyển lớp từ Cổng Đoàn', 'Cổng Đoàn', 'doan:' || coalesce(actor, 'database'));
  NEW."departmentId" := OLD."departmentId";
  NEW."classId" := OLD."classId";
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS directory_00_route_member_placement ON public."Member";
CREATE TRIGGER directory_00_route_member_placement INSTEAD OF UPDATE ON public."Member"
  FOR EACH ROW EXECUTE FUNCTION directory.route_member_placement();

-- Explicit Doan provisioning still runs only when new members are introduced through Doan.
CREATE OR REPLACE FUNCTION edu.sync_member_to_edu() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text; actor text;
BEGIN
  IF NOT edu.sync_on() THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW."departmentId" IS NOT DISTINCT FROM OLD."departmentId" THEN RETURN NEW; END IF;
  IF NEW."departmentId" IS NULL THEN RETURN NEW; END IF;
  actor := nullif(current_setting('app.directory_doan_actor', true), '');
  prev := edu.syncing_begin();
  IF actor IS NOT NULL THEN
    PERFORM directory.place_doan_member(NEW.id, actor);
  ELSE
    PERFORM edu.apply_member(NEW.id);
  END IF;
  PERFORM directory.clear_member_placement(NEW.id);
  PERFORM edu.syncing_end(prev);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION directory.attach_class_roster() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE prev text; member_id text; entry record;
BEGIN
  IF NOT edu.sync_on() OR NEW."departmentId" IS NULL OR NEW."departmentId" IS NOT DISTINCT FROM OLD."departmentId"
    OR NOT EXISTS (SELECT 1 FROM directory.academic_year WHERE id = NEW."academicYearId" AND "schoolYear" = edu.cur_school_year())
  THEN RETURN NULL; END IF;
  prev := edu.syncing_begin();
  FOR entry IN
    SELECT e."studentId", coalesce((
      SELECT c."departmentId" FROM directory.enrollment pe JOIN directory.school_class c ON c.id = pe."schoolClassId"
      JOIN directory.academic_year y ON y.id = pe."academicYearId"
      WHERE pe."studentId" = e."studentId" AND y."schoolYear" < edu.cur_school_year() AND c."departmentId" IS NOT NULL
      ORDER BY y."schoolYear" DESC LIMIT 1
    ), m."departmentId", OLD."departmentId") AS previous_department
    FROM directory.enrollment e JOIN directory.student s ON s.id = e."studentId"
    LEFT JOIN public."MemberData" m ON m.id = s."memberId" WHERE e."schoolClassId" = NEW.id
  LOOP
    member_id := directory.attach_doan_profile(entry."studentId", NEW."departmentId");
    PERFORM directory.update_offices_after_placement(member_id, entry.previous_department, NEW."departmentId");
    PERFORM directory.clear_member_placement(member_id);
  END LOOP;
  PERFORM edu.syncing_end(prev);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS directory_class_roster ON directory.school_class;
CREATE TRIGGER directory_class_roster AFTER UPDATE ON directory.school_class
  FOR EACH ROW WHEN (OLD."departmentId" IS DISTINCT FROM NEW."departmentId")
  EXECUTE FUNCTION directory.attach_class_roster();

-- Reconciliation can attach class metadata. A missing enrollment stays missing.
CREATE OR REPLACE FUNCTION edu.sync_reconcile()
RETURNS TABLE(moved_to_doan int, enrolled_in_edu int, issues bigint) LANGUAGE plpgsql AS $$
DECLARE prev text; department record;
BEGIN
  IF edu.sync_on() THEN
    prev := edu.syncing_begin();
    FOR department IN SELECT id FROM public."Department" WHERE NOT "isTeacher" AND "startYear" IS NOT NULL AND "graduatedAt" IS NULL LOOP
      BEGIN
        PERFORM edu.apply_department(department.id);
      EXCEPTION WHEN OTHERS THEN
        PERFORM edu.sync_issue('reconcile.class', SQLERRM || ' [' || SQLSTATE || ']');
      END;
    END LOOP;
    PERFORM edu.syncing_end(prev);
  END IF;
  RETURN QUERY SELECT 0, 0, (SELECT count(*) FROM edu."SyncIssue");
END $$;

CREATE OR REPLACE FUNCTION edu.sync_rollover_run()
RETURNS TABLE(linked int, moved_to_doan int, enrolled_in_edu int, retired int, graduated int, unplaced int, issues bigint) LANGUAGE plpgsql AS $$
DECLARE cur int := edu.cur_school_year(); ay text; r record; k int;
        n_link int := 0; n_moved int := 0; n_ret int := 0; n_grad int := 0; n_unp int := 0;
BEGIN
  SELECT id INTO ay FROM directory.academic_year WHERE "schoolYear" = cur;
  IF NOT edu.sync_on() OR ay IS NULL THEN
    RETURN QUERY SELECT 0, 0, 0, 0, 0, 0, (SELECT count(*) FROM edu."SyncIssue");
    RETURN;
  END IF;
  PERFORM set_config('app.rollover_edu', '1', true);
  FOR r IN SELECT id FROM directory.school_class WHERE "academicYearId" = ay AND "departmentId" IS NULL LOOP
    BEGIN
      UPDATE directory.school_class SET "className" = "className" WHERE id = r.id;
      IF EXISTS (SELECT 1 FROM directory.school_class WHERE id = r.id AND "departmentId" IS NOT NULL) THEN
        n_link := n_link + 1;
        n_moved := n_moved + (SELECT count(*) FROM directory.enrollment e JOIN directory.student s ON s.id = e."studentId"
          WHERE e."schoolClassId" = r.id AND s."memberId" IS NOT NULL);
      END IF;
    EXCEPTION WHEN OTHERS THEN
      PERFORM edu.sync_issue('rollover.link', SQLERRM || ' [' || SQLSTATE || '] ' || r.id);
    END;
  END LOOP;
  PERFORM edu.sync_reconcile();

  IF EXISTS (SELECT 1 FROM directory.school_class WHERE "academicYearId" = ay) THEN
    FOR r IN SELECT d.id, d."startYear", d."accountId", d.name FROM public."Department" d
      WHERE NOT d."isTeacher" AND d."graduatedAt" IS NULL AND d."startYear" IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM directory.school_class c WHERE c."departmentId" = d.id AND c."academicYearId" = ay)
    LOOP
      BEGIN
        IF 10 + (cur - 1) - r."startYear" >= 12 THEN
          UPDATE public."Member" SET status = 'GRADUATED', "updatedAt" = now() WHERE "departmentId" = r.id AND status = 'ACTIVE';
          UPDATE public."User" SET status = 'LOCKED', "updatedAt" = now() WHERE id IN (SELECT "userId" FROM public."Member" WHERE "departmentId" = r.id);
          n_grad := n_grad + 1;
        ELSE
          SELECT count(*) INTO k FROM public."Member" WHERE "departmentId" = r.id AND status = 'ACTIVE';
          IF k > 0 THEN
            n_unp := n_unp + k;
            PERFORM edu.sync_issue('rollover.unplaced', k || ' đoàn viên của ' || r.name || ' chưa được xếp lớp năm mới; chi đoàn được giữ lại');
            CONTINUE;
          END IF;
          n_ret := n_ret + 1;
        END IF;
        UPDATE public."User" SET role = 'MEMBER', "updatedAt" = now() WHERE role IN ('SECRETARY', 'MONITOR')
          AND (id IN (SELECT "secretaryId" FROM public."Department" WHERE id = r.id)
          OR id IN (SELECT "userId" FROM public."DepartmentMonitor" WHERE "departmentId" = r.id));
        DELETE FROM public."DepartmentMonitor" WHERE "departmentId" = r.id;
        UPDATE public."Department" SET "graduatedAt" = now(), "secretaryId" = NULL, "presidentId" = NULL, "updatedAt" = now() WHERE id = r.id;
        IF r."accountId" IS NOT NULL THEN UPDATE public."User" SET status = 'LOCKED', "updatedAt" = now() WHERE id = r."accountId"; END IF;
      EXCEPTION WHEN OTHERS THEN
        PERFORM edu.sync_issue('rollover.retire', SQLERRM || ' [' || SQLSTATE || '] ' || r.name);
      END;
    END LOOP;
  ELSE
    PERFORM edu.sync_issue('rollover.noclasses', 'Năm học hiện hành chưa có lớp ở EduConnect; chưa đóng chi đoàn cũ');
  END IF;
  PERFORM set_config('app.rollover_edu', '', true);
  RETURN QUERY SELECT n_link, n_moved, 0, n_ret, n_grad, n_unp, (SELECT count(*) FROM edu."SyncIssue");
END $$;

SELECT edu.syncing_begin();
UPDATE public."MemberData" m SET "departmentId" = NULL, "classId" = NULL
FROM directory.student s WHERE s."memberId" = m.id
  AND EXISTS (SELECT 1 FROM directory.roster_assignment(s.id));
SELECT edu.syncing_end('');
