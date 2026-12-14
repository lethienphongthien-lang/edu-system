import Link from "next/link";
import { Download, Search } from "lucide-react";
import { Empty, Flash } from "@/components/ui";
import { classReport } from "@/lib/class-report";
import { formatDate, formatScore, searchKey } from "@/lib/format";
import { getClass } from "@/lib/owned";
import { ClassHead } from "./ClassHead";

export default async function ClassScores({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; q?: string; loc?: string }> }) {
  const { id } = await params;
  const [{ cls }, query] = await Promise.all([getClass(id), searchParams]);
  const { students, modules, scores } = await classReport(id, cls.subject_id);
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const key = searchKey(search);
  const status = query.loc === "chua-lam" || query.loc === "da-lam" ? query.loc : "";
  const active = students.filter((s) => s.last_activity).length;
  const matching = students.filter((s) => searchKey(`${s.full_name} ${s.username ?? ""}`).includes(key) &&
    (!status || (status === "da-lam" ? !!s.last_activity : !s.last_activity)));
  return (
    <>
      <ClassHead id={id} name={cls.name} subject={cls.subject} code={cls.join_code} active="diem"
        actions={<><a className="vx-btn ghost" href={`/gv/lop/${id}/bao-cao`}><Download size={16} /> Xuất CSV</a><Link className="vx-btn" href={`/gv/lop/${id}/moi`}>Mời học sinh</Link></>} />
      <Flash ok={query.ok} />
      <div className="ui-stats">
        <div className="ui-stat"><b>{students.length}</b>Học sinh</div>
        <div className="ui-stat"><b>{active}</b>Đã làm bài</div>
        <div className="ui-stat"><b>{students.reduce((count, s) => count + s.attempts, 0)}</b>Lượt luyện và thi</div>
        <Link className="ui-stat" href={`/gv/lop/${id}/bai-nop?loc=cho`}><b>{students.reduce((count, s) => count + s.pending, 0)}</b>Bài viết chờ chấm</Link>
      </div>
      {!students.length ? <Empty title="Lớp chưa có học sinh" action={<Link className="vx-btn" href={`/gv/lop/${id}/moi`}>Mời học sinh</Link>} /> : (
        <>
          <form className="vx-card learn-filters">
            <label><span className="vx-sm">Tìm học sinh</span><input name="q" className="vx-input" type="search" maxLength={100} defaultValue={search} /></label>
            <label><span className="vx-sm">Tiến độ</span><select name="loc" className="vx-select" defaultValue={status}><option value="">Tất cả</option><option value="da-lam">Đã làm bài</option><option value="chua-lam">Chưa làm bài</option></select></label>
            <button type="submit" className="vx-btn"><Search size={16} /> Lọc bảng điểm</button>
          </form>
          {!matching.length ? <Empty title="Không có học sinh phù hợp" /> : (
            <div className="vx-card vx-table-scroll">
              <table className="vx-table learn-class-table">
                <thead><tr><th>Học sinh</th><th>Hoạt động cuối</th><th>Bài viết</th>{modules.map((m) => <th key={m.id}>{m.title}</th>)}</tr></thead>
                <tbody>{matching.map((s) => <tr key={s.id}>
                  <td><b>{s.full_name}</b>{s.username && <div className="vx-muted vx-sm">{s.username}</div>}</td>
                  <td>{s.last_activity ? formatDate(s.last_activity) : "Chưa làm bài"}</td>
                  <td>{s.essays ? <Link href={`/gv/lop/${id}/bai-nop?q=${encodeURIComponent(s.full_name)}`}>{s.essays} bài</Link> : "–"}</td>
                  {modules.map((m) => {
                    const b = scores.get(`${s.id}:${m.id}`);
                    return <td key={m.id}>{b ? <><b>{formatScore(Number(b.best))}</b> <span className="vx-sm vx-muted">({b.n} lần)</span></> : <span className="vx-muted">–</span>}</td>;
                  })}
                </tr>)}</tbody>
              </table>
              <p className="vx-sm vx-muted">Điểm cao nhất và số lần làm theo từng mô-đun. Tệp CSV gồm toàn bộ lớp.</p>
            </div>
          )}
        </>
      )}
    </>
  );
}
