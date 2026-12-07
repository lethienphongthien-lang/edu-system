-- Cho DB đã chạy migrate-local.sql: thêm vai trò Thư viện riêng (chạy lại được nhiều lần).
-- psql -X -d <database> -f apps/library/prisma/account-role.sql
BEGIN;
CREATE TABLE IF NOT EXISTS library."AccountRole" (
  "accountId" text PRIMARY KEY, role text NOT NULL CHECK (role IN ('ADMIN','LIBRARIAN')),
  "updatedBy" text, "updatedAt" timestamptz NOT NULL DEFAULT now()
);
-- Vai trò Thư viện: quản trị tối cao luôn là ADMIN; còn lại ưu tiên vai trò gán riêng ở library."AccountRole",
-- chưa gán thì mặc định theo hồ sơ (như trước đây) để không ai mất quyền khi nâng cấp.
CREATE OR REPLACE VIEW library."SharedAccount" AS
SELECT a.id, a.username, a."passwordHash", coalesce(s."fullName", a."fullName") AS "fullName",
  CASE WHEN a.role = 'ADMIN' AND a."superAdmin" THEN 'ADMIN'
    WHEN ar.role IS NOT NULL THEN ar.role
    WHEN 'ADMIN' = ANY(u.roles) THEN 'ADMIN'
    WHEN u.roles && ARRAY['LIBRARIAN','PRINCIPAL','VICE_PRINCIPAL']::edu."Role"[] THEN 'LIBRARIAN'
    WHEN s.id IS NOT NULL THEN 'READER' END AS role,
  (a.status = 'ACTIVE' AND coalesce(u."isActive", a."superAdmin") AND (u."lockedUntil" IS NULL OR u."lockedUntil" <= now())) AS enabled,
  a."mustChangePassword", u."tokensValidAfter" AT TIME ZONE 'UTC' AS "tokensValidAfter", s.id AS "studentId"
FROM public."User" a LEFT JOIN edu."User" u ON u."accountId" = a.id LEFT JOIN directory.student s ON s."userId" = u.id
LEFT JOIN library."AccountRole" ar ON ar."accountId" = a.id
WHERE a.role NOT IN ('GUEST','DEPARTMENT_ACCOUNT');
COMMIT;
