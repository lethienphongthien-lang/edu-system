import { requireRole } from "@/lib/auth/session";
import { PageHeader } from "@/components/ui/misc";
import { RolesManager } from "./roles-manager";

export const metadata = { title: "Phân quyền" };

export default async function Page() {
  await requireRole(["ADMIN"]);
  return (
    <div className="space-y-4">
      <PageHeader title="Phân quyền" description="Chi đoàn: giao hoặc thu hồi Bí thư, Cờ đỏ, Lớp trưởng cho học sinh. Ban chấp hành: bổ nhiệm giáo viên, đổi chức danh, thu hồi (chỉ quản trị tối cao). Bấm vào một dòng để chỉnh." />
      <RolesManager />
    </div>
  );
}
