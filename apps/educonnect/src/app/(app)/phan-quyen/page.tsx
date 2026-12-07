import { requireRole, ADMIN_ROLES } from "@/lib/guard";
import { Title } from "@/components/ui";
import { RolesManager } from "./roles-manager";

export default async function Page() {
  await requireRole(...ADMIN_ROLES);
  return (
    <>
      <Title>Phân quyền</Title>
      <p className="mb-3 text-sm text-slate-500">Bấm vào một tài khoản để chọn vai trò. Tài khoản quản trị được bảo vệ; vai trò học sinh gắn với hồ sơ học sinh.</p>
      <RolesManager />
    </>
  );
}
