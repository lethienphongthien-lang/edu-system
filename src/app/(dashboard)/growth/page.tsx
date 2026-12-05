import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { memberScope } from "@/lib/services/queries";
import { Avatar, DataTable, EmptyState, PageHeader, Pagination, Td, Th } from "@/components/ui/misc";
import { FilterBar } from "@/components/ui/filter-bar";
import { buttonClass } from "@/components/ui/button";
import { formatDate, pageParam, str } from "@/utils";

export async function generateMetadata() { return { title: "Quá trình trưởng thành" }; }
const PAGE_SIZE = 20;

export default async function GrowthListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole(["ADMIN", "SECRETARY", "DEPARTMENT_ACCOUNT", "MONITOR", "MEMBER"]);
  // Đoàn viên chỉ có một người để xem là chính mình: vào thẳng trang của mình.
  if (user.role === "MEMBER" || user.role === "MONITOR") redirect(user.memberId ? `/growth/${user.memberId}` : "/dashboard");
  const admin = user.role === "ADMIN";
  const sp = await searchParams;
  const q = str(sp.q), dept = str(sp.dept);
  const page = pageParam(sp.page);
  const where: Prisma.MemberWhereInput = {
    AND: [
      memberScope(user), // Admin: tất cả; bí thư / giáo viên chủ nhiệm: chỉ Chi đoàn của mình
      q ? { OR: [{ fullName: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } }] } : {},
      dept && admin ? { departmentId: dept } : {},
    ],
  };
  const [rows, total, departments] = await Promise.all([
    db.member.findMany({ where, orderBy: [{ department: { name: "asc" } }, { fullName: "asc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: { id: true, code: true, fullName: true, isDoanVien: true, joinedAt: true, createdAt: true, totalPoints: true, class: { select: { name: true } }, department: { select: { name: true } }, _count: { select: { attendances: true, violations: true, points: { where: { type: "ACTIVITY" as const, reason: { startsWith: "Tình nguyện: " } } } } } } }),
    db.member.count({ where }),
    admin ? db.department.findMany({ where: { graduatedAt: null, deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } }) : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHeader title="Quá trình trưởng thành" description={admin ? "Xem quá trình tham gia và thay đổi hành vi của từng đoàn viên trong toàn trường." : "Xem quá trình tham gia và thay đổi hành vi của đoàn viên trong lớp bạn phụ trách."} />
      <FilterBar fields={[{ type: "search", name: "q", placeholder: "Tìm theo tên hoặc mã đoàn viên" }, ...(admin ? [{ type: "select" as const, name: "dept", label: "Chi đoàn", options: departments.map((d) => ({ value: d.id, label: d.name })) }] : [])]} />
      {rows.length === 0 ? <div className="rounded-lg border border-border bg-white/85"><EmptyState title="Không có đoàn viên nào" description="Thử bỏ bớt bộ lọc." /></div> : (
        <DataTable>
          <thead><tr><Th>Đoàn viên</Th><Th>Lớp / Chi đoàn</Th><Th>{"Vào Đoàn / tham gia"}</Th><Th className="text-right">Hoạt động</Th><Th className="text-right">Điểm</Th><Th className="text-right">Vi phạm</Th><Th /></tr></thead>
          <tbody>{rows.map((m) => (
            <tr key={m.id} className="border-t border-border">
              <Td><Link href={`/growth/${m.id}`} className="flex items-center gap-2.5 font-medium hover:text-primary"><Avatar name={m.fullName} /><span>{m.fullName}<span className="block text-xs font-normal text-muted">{m.code}{!m.isDoanVien && " · thanh niên"}</span></span></Link></Td>
              <Td className="whitespace-nowrap">{m.class.name} · {m.department.name}</Td>
              <Td className="whitespace-nowrap">{formatDate(m.joinedAt ?? m.createdAt)}</Td>
              <Td className="text-right tabular-nums">{m._count.attendances + m._count.points}</Td>
              <Td className="text-right tabular-nums">{m.totalPoints}</Td>
              <Td className="text-right tabular-nums">{m._count.violations}</Td>
              <Td className="text-right"><Link href={`/growth/${m.id}`} className={buttonClass("secondary", "sm")}>Xem quá trình</Link></Td>
            </tr>
          ))}</tbody>
        </DataTable>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} basePath="/growth" params={{ q, dept }} />
    </>
  );
}
