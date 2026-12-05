import Link from "next/link";
import { resolveFilters, type SP } from "@/lib/filters";
import { diary } from "@/lib/queries/diary";
import { timetableChoices } from "@/lib/queries/timetable";
import { fmtDay } from "@/lib/dates";
import { Badge, BarList, DataTable, Kpi, LineChart, Row, S, Section, Stat } from "@/components/ui";
import { Donut } from "@/components/charts";
import { FilterBar, qs } from "@/components/filter-bar";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const DOW = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const r = await resolveFilters(sp);
  if (!r) return <p className="empty">Chưa có năm học nào trong hệ thống.</p>;
  const cls = one(sp.cls);
  const [d, ch] = await Promise.all([diary(r.f, { date: one(sp.date) || undefined, classId: cls || undefined }), timetableChoices(r.f)]);
  const q = qs(r);
  const dowName = d.dow === 0 ? "Chủ nhật" : DOW[d.dow - 1];
  return (
    <>
      <header className="top">
        <div>
          <h1>Sổ đầu bài</h1>
          <div className="sub">{d.hasTimetable ? <>Ngày {fmtDay(d.date)} ({dowName}). Đã ghi sổ = có bản ghi cho tiết đó; hôm nay "chưa ghi" gồm cả tiết chưa diễn ra.</> : "Chưa có thời khóa biểu trong học kỳ này."}</div>
        </div>
        <FilterBar r={r} show={["year", "term", "grade", "days"]}>
          <label>Lớp<select name="cls" defaultValue={cls}><option value="">Tất cả</option>{ch.classes.map((c) => <option key={c.id} value={c.id}>{c.className}</option>)}</select></label>
          <label>Ngày<input type="date" name="date" defaultValue={d.date} /></label>
        </FilterBar>
      </header>
      {!d.hasTimetable ? <p className="empty">Chưa có tiết nào trong thời khóa biểu cho lựa chọn này.</p> : (
        <>
          <Kpi n={5}>
            <Stat label="Tiết trong ngày" value={d.total} note={d.dow === 0 ? "Chủ nhật, nhà trường nghỉ" : `${d.classes} lớp có tiết`} />
            <Stat label="Đã ghi sổ" value={d.logged} note={d.pct === null ? undefined : `${d.pct}% số tiết`} tone={d.pct !== null && d.pct >= 90 ? "good" : undefined} />
            <Stat label="Chưa ghi sổ" value={d.missing} tone={d.missing ? "warn" : "good"} note={d.date === d.today ? "gồm cả tiết chưa diễn ra" : undefined} />
            <Stat label="Lớp ghi đủ tiết" value={`${d.classesFull}/${d.classes}`} />
            <Stat label="Lượt học sinh vắng" value={d.absent} note="theo các tiết đã ghi" />
          </Kpi>
          <Row>
            <S span={4}><Donut title="Tình trạng ghi sổ trong ngày" items={[{ label: "Đã ghi sổ", value: d.logged }, { label: "Chưa ghi sổ", value: d.missing }]} centerLabel="tiết" empty="Không có tiết trong ngày." /></S>
            <S span={8}><LineChart title={`Tỷ lệ ghi sổ mỗi ngày (${r.f.days} ngày, %)`} points={d.trend} unit="%" /></S>
          </Row>
          <Row>
            <S span={6}><BarList title="Giáo viên ghi sổ thấp nhất (%)" bars={d.teachers} unit="%" max={100} empty="Chưa có dữ liệu các ngày trước." /></S>
            <S span={3}><BarList title="Lớp ghi sổ thấp nhất (%)" bars={d.classesLow} unit="%" max={100} /></S>
            <S span={3}><Donut title="Nề nếp các tiết đã ghi" items={d.ratings} palette="status" centerLabel="tiết" empty="Chưa có tiết nào được xếp loại." /></S>
          </Row>
          <Section title={`Sổ đầu bài ngày ${fmtDay(d.date)}`}>
            <DataTable rows={d.rows} csv={`/api/export?type=so-dau-bai&${q}&date=${d.date}${cls ? `&cls=${cls}` : ""}`} empty="Không có tiết trong ngày này."
              cols={[
                { head: "Tiết", cell: (x) => x.period, align: "right" },
                { head: "Lớp", cell: (x) => <Link href={`/lop-hoc/${x.classId}?${q}`}>{x.className}</Link> },
                { head: "Môn", cell: (x) => x.subject },
                { head: "Giáo viên", cell: (x) => x.teacher },
                { head: "Tên bài, nội dung", cell: (x) => (x.logged ? <>{x.title ?? <span className="sub">(chưa nhập tên bài)</span>}{x.note ? <><br /><span className="sub">{x.note}</span></> : null}</> : "—") },
                { head: "Vắng", cell: (x) => (x.logged ? x.absent : "—"), align: "right" },
                { head: "Nề nếp", cell: (x) => x.rating ?? "—" },
                { head: "Trạng thái", cell: (x) => (x.logged ? <Badge tone="good">Đã ghi</Badge> : <Badge tone="warn">Chưa ghi</Badge>) },
              ]} />
          </Section>
          {d.lowTeachers.length > 0 && (
            <Section title="Giáo viên còn thiếu tiết chưa ghi sổ (các ngày trước)">
              <DataTable rows={d.lowTeachers} empty="Không có." cols={[{ head: "Giáo viên", cell: (t) => t.name }, { head: "Tiết theo TKB", cell: (t) => t.total, align: "right" }, { head: "Đã ghi", cell: (t) => t.logged, align: "right" }, { head: "Thiếu", cell: (t) => t.total - t.logged, align: "right" }, { head: "Tỷ lệ", cell: (t) => <Badge tone={t.pct < 50 ? "bad" : "warn"}>{t.pct}%</Badge>, align: "right" }]} />
            </Section>
          )}
        </>
      )}
    </>
  );
}
