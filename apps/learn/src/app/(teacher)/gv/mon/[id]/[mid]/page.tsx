import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { deleteItem, moveItemAction } from "@/actions/teacher";
import { DeleteForm, Empty, Flash } from "@/components/ui";
import { KIND_LABEL, getModule } from "@/lib/owned";
import { ModuleHead } from "./ModuleHead";

export const dynamic = "force-dynamic";
type Item = { id: string; title?: string; tag?: string; questions?: unknown[]; passage?: string; speech?: { text?: string }; minWords?: number; minutes?: number; prepSeconds?: number; speakSeconds?: number; front?: string; back?: string };
const ADD = { quiz: "+ Thêm đề", writing: "+ Thêm đề viết", speaking: "+ Thêm đề nói", flashcards: "+ Thêm thẻ" } as const;

function summary(kind: string, it: Item) {
  if (kind === "quiz") return `${it.questions?.length ?? 0} câu hỏi${it.passage ? " · có đoạn văn" : ""}${it.speech?.text ? " · có bài nghe" : ""}`;
  if (kind === "writing") return `Tối thiểu ${it.minWords} từ · ${it.minutes} phút`;
  if (kind === "speaking") return `Chuẩn bị ${it.prepSeconds}s · nói ${it.speakSeconds}s`;
  return it.back ?? "";
}

export default async function ModuleItems({ params, searchParams }: { params: Promise<{ id: string; mid: string }>; searchParams: Promise<{ ok?: string; n?: string; bo?: string }> }) {
  const { id, mid } = await params;
  const [{ subject: s, module: m }, q] = await Promise.all([getModule(id, mid), searchParams]);
  const items = m.content as Item[];
  const base = `/gv/mon/${id}/${mid}`;
  const extra = q.ok === "nhap-the" ? `(${q.n} thẻ${q.bo ? `, bỏ qua ${q.bo} dòng không hợp lệ` : ""})` : undefined;
  return (
    <>
      <ModuleHead sid={id} mid={mid} subject={s.name} title={m.title} kind={KIND_LABEL[m.kind]} active="danh-sach"
        actions={<>{m.kind === "flashcards" && <Link className="vx-btn ghost" href={`${base}/nhap`}>Nhập hàng loạt</Link>}<Link className="vx-btn" href={`${base}/moi`}>{ADD[m.kind]}</Link></>} />
      <Flash ok={q.ok} extra={extra} />
      {items.length === 0 ? <Empty title="Chưa có nội dung" action={<Link className="vx-btn" href={`${base}/moi`}>{ADD[m.kind].replace("+ ", "")}</Link>}>Học sinh sẽ thấy mô-đun này sau khi bạn thêm ít nhất một mục.</Empty> : (
        <div className="ui-list">
          {items.map((it, i) => (
            <div key={it.id} className="ui-row">
              <span className="vx-muted" style={{ width: 28 }}>{i + 1}</span>
              <Link href={`${base}/${it.id}`} className="grow" style={{ color: "inherit" }}>
                <b>{it.title ?? it.front}{it.tag && <span className="vx-tag" style={{ marginLeft: ".5rem" }}>{it.tag}</span>}</b>
                <span className="vx-sm vx-muted">{summary(m.kind, it)}</span>
              </Link>
              <form action={moveItemAction.bind(null, id, mid, it.id, -1)}><button type="submit" className="vx-btn ghost sm" disabled={i === 0} aria-label="Lên"><ArrowUp size={14} /></button></form>
              <form action={moveItemAction.bind(null, id, mid, it.id, 1)}><button type="submit" className="vx-btn ghost sm" disabled={i === items.length - 1} aria-label="Xuống"><ArrowDown size={14} /></button></form>
              <Link className="vx-btn ghost sm" href={`${base}/${it.id}`}>Sửa</Link>
              <DeleteForm small action={deleteItem.bind(null, id, mid, it.id)} confirm="Xoá mục này?" />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
