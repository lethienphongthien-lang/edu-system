import Link from "next/link";
import { Empty, Flash } from "@/components/ui";
import { SubjectHead } from "./SubjectHead";
import { KIND_LABEL, getSubject } from "@/lib/owned";
import { rows } from "@/lib/db";
import type { ModuleRow } from "@/lib/content";

export const dynamic = "force-dynamic";
const count = (m: ModuleRow) => (m.kind === "quiz" ? `${m.content.length} đề` : m.kind === "flashcards" ? `${m.content.length} thẻ` : `${m.content.length} đề`);

export default async function SubjectContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { id } = await params;
  const [{ subject: s }, q] = await Promise.all([getSubject(id), searchParams]);
  const mods = await rows<ModuleRow>("SELECT * FROM learn.module WHERE subject_id=$1 ORDER BY position, updated_at", [id]);
  const classes = await rows<{ id: string; name: string; students: number }>("SELECT c.id, c.name, (SELECT count(*)::int FROM learn.student x WHERE x.class_id=c.id) AS students FROM learn.class c WHERE c.subject_id=$1 ORDER BY c.created_at", [id]);
  return (
    <>
      <SubjectHead id={id} name={s.name} tagline={s.tagline} active="noi-dung" actions={<><Link className="vx-btn ghost" href={`/gv/mon/${id}/thu-vien`}>Thư viện học liệu</Link><Link className="vx-btn" href={`/gv/mon/${id}/moi`}>+ Thêm mô-đun</Link></>} />
      <Flash ok={q.ok} />
      {mods.length === 0 ? <Empty title="Môn học chưa có nội dung" action={<Link className="vx-btn" href={`/gv/mon/${id}/moi`}>Thêm mô-đun đầu tiên</Link>}>Mô-đun là một nhóm bài cùng loại, ví dụ “Nghe”, “Từ vựng Unit 1”.</Empty> : (
        <div className="vx-grid">
          {mods.map((m) => (
            <Link key={m.id} href={`/gv/mon/${id}/${m.id}`} className="vx-tile" style={{ "--c": m.color } as React.CSSProperties}>
              <span className="vx-tag">{KIND_LABEL[m.kind]}</span>{m.config.visible === false && <span className="vx-tag ml-2">Đang ẩn</span>}<h3>{m.title}</h3><p>{m.descr || "Chưa có mô tả"}</p><p style={{ marginTop: ".5rem", fontWeight: 700 }}>{count(m)}</p>
            </Link>
          ))}
        </div>
      )}
      <h2 className="ui-section">Lớp đang dùng môn này</h2>
      {classes.length === 0 ? <div className="vx-card vx-muted">Chưa có lớp nào. <Link href={`/gv/lop/moi?mon=${id}`}>Tạo lớp cho môn này</Link></div> : (
        <div className="ui-list">{classes.map((c) => <Link key={c.id} href={`/gv/lop/${c.id}`} className="ui-row" style={{ color: "inherit" }}><b className="grow">{c.name}</b><span className="vx-muted">{c.students} học sinh</span></Link>)}</div>
      )}
    </>
  );
}
