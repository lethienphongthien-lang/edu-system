import type { Resolved } from "@/lib/filters";
import { DAY_OPTIONS } from "@/lib/filters";

/** Bộ lọc dạng form GET: đổi lựa chọn rồi bấm "Áp dụng", trạng thái nằm trong URL nên chia sẻ được. */
export function FilterBar({ r, show = ["year", "term", "grade"], children }: { r: Resolved; show?: ("year" | "term" | "grade" | "days")[]; children?: React.ReactNode }) {
  return (
    <form className="filters" method="get">
      {show.includes("year") && (
        <label>Năm học
          <select name="year" defaultValue={r.year.id}>{r.years.map((y) => <option key={y.id} value={y.id}>{y.yearName}</option>)}</select>
        </label>
      )}
      {show.includes("term") && (
        <label>Học kỳ
          <select name="term" defaultValue={r.term?.id ?? ""}>{r.terms.map((t) => <option key={t.id} value={t.id}>{t.termName}</option>)}</select>
        </label>
      )}
      {show.includes("grade") && (
        <label>Khối
          <select name="grade" defaultValue={r.f.gradeId ?? ""}>
            <option value="">Tất cả</option>
            {r.grades.map((g) => <option key={g.id} value={g.id}>{g.gradeName}</option>)}
          </select>
        </label>
      )}
      {show.includes("days") && (
        <label>Khoảng thời gian
          <select name="days" defaultValue={String(r.f.days)}>{DAY_OPTIONS.map((d) => <option key={d} value={d}>{d} ngày gần nhất</option>)}</select>
        </label>
      )}
      {children}
      <button type="submit">Áp dụng</button>
    </form>
  );
}

/** Chuỗi query giữ nguyên bộ lọc, dùng cho liên kết xuất CSV. */
export function qs(r: Resolved, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ year: r.year.id, days: String(r.f.days), ...extra });
  if (r.term) p.set("term", r.term.id);
  if (r.f.gradeId) p.set("grade", r.f.gradeId);
  return p.toString();
}
