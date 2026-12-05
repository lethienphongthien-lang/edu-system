import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { resolveFilters } from "@/lib/filters";
import { attendance } from "@/lib/queries/attendance";
import { academics } from "@/lib/queries/academics";
import { library } from "@/lib/queries/library";
import { teachers } from "@/lib/queries/teachers";
import { diary } from "@/lib/queries/diary";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // chặn công thức khi mở bằng Excel
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (head: string[], rows: unknown[][]) => "﻿" + [head, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");

/** Xuất CSV. Cùng điều kiện truy cập với dashboard (Hiệu trưởng, Hiệu phó, Quản trị tối cao). */
export async function GET(req: NextRequest) {
  const viewer = await getViewer();
  if (viewer.status !== "ok") return new NextResponse("Không có quyền", { status: 403 });
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const r = await resolveFilters(sp);
  if (!r) return new NextResponse("Chưa có năm học", { status: 404 });
  const type = sp.type;
  let body: string;
  if (type === "vang") {
    const a = await attendance(r.f);
    body = csv(["Mã", "Họ tên", "Lớp", "Số ngày vắng", "Số tiết vắng", "Tiết không phép"], a.allStudents.map((s) => [s.code, s.name, s.className, s.dayCount, s.periods, s.unexcused]));
  } else if (type === "diem-thap") {
    const a = await academics(r.f);
    body = csv(["Mã", "Họ tên", "Lớp", "Điểm trung bình", "Số môn"], a.atRisk.map((s) => [s.code, s.name, s.className, s.avg.toFixed(2), s.n]));
  } else if (type === "qua-han") {
    const l = await library(r.f);
    body = csv(["Mã phiếu", "Học sinh", "Mã HS", "Lớp", "Sách", "Ngày mượn", "Hạn trả", "Trễ (ngày)"], l.overdueRows.map((o) => [o.code, o.student, o.studentCode, o.className, o.books, o.borrowed, o.due, o.lateDays]));
  } else if (type === "giao-vien") {
    const t = await teachers(r.f);
    body = csv(["Mã", "Họ tên", "Môn", "Chủ nhiệm", "Môn-lớp phụ trách", "Đã có điểm", "Tiến độ (%)", "Bài đăng 30 ngày", "Lượt coi thi"], t.rows.map((x) => [x.code, x.name, x.subjects, x.homeroom, x.assignments, x.scored, x.progress.toFixed(0), x.posts30, x.invigilations]));
  } else if (type === "so-dau-bai") {
    const d = await diary(r.f, { date: sp.date || undefined, classId: sp.cls || undefined });
    body = csv(["Ngày", "Tiết", "Lớp", "Môn", "Giáo viên", "Phòng", "Trạng thái", "Tên bài", "Ghi chú", "Vắng", "Nề nếp"], d.rows.map((x) => [d.date, x.period, x.className, x.subject, x.teacher, x.room, x.logged ? "Đã ghi" : "Chưa ghi", x.title, x.note, x.absent, x.rating]));
  } else return new NextResponse("Loại báo cáo không hợp lệ", { status: 400 });
  return new NextResponse(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${type}-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "private, no-store" } });
}
