/**
 * Tài khoản dùng chung với Cổng Đoàn nào được vào EduConnect (các điều kiện này cũng được ép ở tầng DB, xem migration
 * 20261205000000_superadmin_edu_access):
 *  - chi đoàn (DEPARTMENT_ACCOUNT): không bao giờ;
 *  - BCH thường (ADMIN): chỉ khi là giáo viên hiện có và không phải học sinh; quyền EduConnect lấy từ edu.User.roles;
 *  - quản trị tối cao (ADMIN + superAdmin): chỉ khi có hồ sơ EduConnect vai trò ADMIN, không phải học sinh.
 */
export function forbiddenSharedAccount(u: { accountRole: string; accountSuperAdmin: boolean; teacher: unknown; roles: readonly string[] }): boolean {
  if (u.accountRole === "DEPARTMENT_ACCOUNT") return true;
  if (u.accountRole !== "ADMIN") return false;
  if (u.roles.includes("STUDENT")) return true;
  return u.accountSuperAdmin ? !u.roles.includes("ADMIN") : !u.teacher;
}
