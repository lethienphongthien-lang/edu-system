-- Quản trị tối cao (public."User": role ADMIN + superAdmin) được có hồ sơ EduConnect, nhưng CHỈ khi hồ sơ đó
-- được tạo tường minh với vai trò ADMIN và không phải học sinh. Mọi quy tắc khác giữ nguyên:
--   * tài khoản chi đoàn (DEPARTMENT_ACCOUNT) không bao giờ gắn với EduConnect;
--   * ADMIN thường chỉ gắn được khi là giáo viên và không phải học sinh.
CREATE OR REPLACE FUNCTION edu.enforce_account_role() RETURNS trigger AS $$
DECLARE a public."User"%ROWTYPE;
BEGIN
  SELECT * INTO a FROM public."User" WHERE id = NEW."accountId";
  IF a.role::text = 'DEPARTMENT_ACCOUNT' OR (a.role::text = 'ADMIN' AND
    CASE WHEN a."superAdmin"
      THEN NOT ('ADMIN'::edu."Role" = ANY(NEW.roles)) OR 'STUDENT'::edu."Role" = ANY(NEW.roles)
      ELSE NOT EXISTS (SELECT 1 FROM edu."Teacher" t WHERE t."userId" = NEW.id) OR 'STUDENT'::edu."Role" = ANY(NEW.roles)
    END) THEN
    RAISE EXCEPTION 'Tài khoản chỉ thuộc Cổng thông tin Đoàn; chỉ giáo viên được liên kết quyền BCH, quản trị tối cao cần hồ sơ EduConnect vai trò ADMIN' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION edu.sync_account_role_guard() RETURNS trigger AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM edu."User" u WHERE u."accountId" = NEW.id AND
    (NEW.role::text = 'DEPARTMENT_ACCOUNT' OR (NEW.role::text = 'ADMIN' AND
      CASE WHEN NEW."superAdmin"
        THEN NOT ('ADMIN'::edu."Role" = ANY(u.roles)) OR 'STUDENT'::edu."Role" = ANY(u.roles)
        ELSE 'STUDENT'::edu."Role" = ANY(u.roles) OR NOT EXISTS (SELECT 1 FROM edu."Teacher" t WHERE t."userId" = u.id)
      END))) THEN
    RAISE EXCEPTION 'Chỉ nhân sự giáo viên được dùng chung tài khoản BCH; quản trị tối cao cần hồ sơ EduConnect vai trò ADMIN, không cấp chéo quyền học sinh';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
