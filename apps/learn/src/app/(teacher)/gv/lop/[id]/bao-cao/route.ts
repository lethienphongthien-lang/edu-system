import { classReport, csvField } from "@/lib/class-report";
import { formatDate } from "@/lib/format";
import { getClass } from "@/lib/owned";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { cls } = await getClass(id);
  const { students, modules, scores } = await classReport(id, cls.subject_id);
  const data = [
    ["Học sinh", "Tên đăng nhập", "Lượt trắc nghiệm/thi thử", "Bài viết", "Bài viết chờ chấm", "Hoạt động cuối",
      ...modules.flatMap((m) => [`${m.title} · Điểm cao nhất`, `${m.title} · Số lượt`])],
    ...students.map((s) => [s.full_name, s.username, s.attempts, s.essays, s.pending, s.last_activity ? formatDate(s.last_activity) : "",
      ...modules.flatMap((m) => { const entry = scores.get(`${s.id}:${m.id}`); return [entry?.best ?? "", entry?.n ?? 0]; })]),
  ];
  return new Response("\uFEFF" + data.map((row) => row.map(csvField).join(",")).join("\r\n"), { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="bang-diem-${cls.join_code}.csv"`,
    "Cache-Control": "private, no-store",
  } });
}
