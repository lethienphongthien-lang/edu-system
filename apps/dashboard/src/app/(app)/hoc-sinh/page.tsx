import Link from "next/link";
import { resolveFilters, type SP } from "@/lib/filters";
import { PAGE_SIZE, searchStudents } from "@/lib/queries/students";
import { timetableChoices } from "@/lib/queries/timetable";
import { fmtDate } from "@/lib/dates";
import { Badge, DataTable, Pager } from "@/components/ui";
import { FilterBar, qs } from "@/components/filter-bar";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const r = await resolveFilters(sp);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const q = one(sp.q).trim().slice(0, 60), cls = one(sp.cls), page = Math.max(1, Number(one(sp.page)) || 1);
  const [res, ch] = await Promise.all([searchStudents(r.f, { q: q || undefined, classId: cls || undefined, page }), timetableChoices(r.f)]);
  const base = new URLSearchParams(qs(r)); if (q) base.set("q", q); if (cls) base.set("cls", cls);
  const href = (p: number) => `/hoc-sinh?${base.toString()}&page=${p}`;
  return (
    <>
      <header className="top"><div><h1>Học sinh</h1><div className="sub">Tra cứu học sinh năm học {r.year.yearName}. Chọn một học sinh để xem điểm, chuyên cần, thư viện, hoạt động Đoàn.</div></div>
        <FilterBar r={r} show={["year", "term", "grade"]}>
          <label>Lớp<select name="cls" defaultValue={cls}><option value="">Tất cả</option>{ch.classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}</select></label>
          <label>Tìm kiếm<input type="search" name="q" defaultValue={q} placeholder="Họ tên hoặc mã học sinh" /></label>
        </FilterBar>
      </header>
      <DataTable rows={res.rows} pageSize={PAGE_SIZE} empty="Không tìm thấy học sinh nào."
        cols={[
          { head: "Học sinh", cell: (s) => <Link href={`/hoc-sinh/${s.id}?${qs(r)}`}>{s.name}</Link> },
          { head: "Mã", cell: (s) => s.code ?? "—" },
          { head: "Lớp", cell: (s) => (s.classId ? <Link href={`/lop-hoc/${s.classId}?${qs(r)}`}>{s.className}</Link> : s.className) },
          { head: "Giới tính", cell: (s) => (s.gender === "MALE" ? "Nam" : s.gender === "FEMALE" ? "Nữ" : "—") },
          { head: "Ngày sinh", cell: (s) => (s.dob ? fmtDate(s.dob) : "—") },
          { head: "Điểm TB", cell: (s) => (s.avg === null ? "—" : <Badge tone={s.avg < 5 ? "bad" : s.avg >= 8 ? "good" : "neutral"}>{s.avg.toFixed(2)}</Badge>), align: "right" },
        ]} />
      <Pager page={page} pages={res.pages} total={res.total} href={href} size={PAGE_SIZE} />
    </>
  );
}
