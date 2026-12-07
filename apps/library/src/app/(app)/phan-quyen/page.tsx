import { requireAdmin } from "@/lib/auth";
import { Title } from "@/components/ui";
import { RolesManager } from "./roles-manager";

export default async function Page() {
  await requireAdmin("/phan-quyen");
  return (
    <div className="space-y-4">
      <Title>Phân quyền</Title>
      <p className="text-sm text-slate-500">Bấm vào một tài khoản để chọn vai trò Thư viện.</p>
      <RolesManager />
    </div>
  );
}
