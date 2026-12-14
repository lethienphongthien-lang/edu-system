"use client";
import { useActionState } from "react";
import { createClass, createModule, createSubject, importCards, importTemplateModules } from "@/actions/teacher";
import type { FormState } from "@/actions/auth";

function Shell({ run, state, pending, submit, cancel, children }: { run: (f: FormData) => void; state: FormState; pending: boolean; submit: string; cancel: string; children: React.ReactNode }) {
  return (
    <form action={run} className="vx-card vx-form">
      {children}
      {state?.error && <p role="alert" style={{ color: "#dc2626", fontWeight: 600 }}>{state.error}</p>}
      <div className="vx-row">
        <button className="vx-btn" type="submit" disabled={pending}>{pending ? "Đang xử lý…" : submit}</button>
        <a className="vx-btn ghost" href={cancel}>Huỷ</a>
      </div>
    </form>
  );
}
const L = ({ t, children, hint }: { t: string; hint?: string; children: React.ReactNode }) => <label className="fld"><span className="lbl">{t}</span>{hint && <span className="hint">{hint}</span>}<span style={{ display: "block", marginTop: ".35rem" }}>{children}</span></label>;

export function CreateSubjectForm({ templates }: { templates: { key: string; label: string; desc: string; emoji: string }[] }) {
  const [s, run, pending] = useActionState(createSubject, undefined);
  return (
    <Shell run={run} state={s} pending={pending} submit="Tạo môn học" cancel="/gv/mon">
      <L t="Tên môn học"><input name="name" required maxLength={100} className="vx-input" placeholder="Ví dụ: Tiếng Anh 10, Hoá học 9…" autoFocus /></L>
      <div className="fld">
        <span className="lbl">Bắt đầu từ</span><span className="hint">Chọn một mẫu có sẵn nội dung để sửa lại, hoặc bắt đầu từ môn trống.</span>
        <div className="ui-templates">
          {templates.map((tp, i) => (
            <label key={tp.key} className="ui-tpl">
              <input type="radio" name="template" value={tp.key} defaultChecked={i === 0} />
              <span className="ui-tpl-body"><span className="ui-tpl-emoji" aria-hidden>{tp.emoji}</span><b>{tp.label}</b><span className="vx-sm vx-muted">{tp.desc}</span></span>
            </label>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function CreateModuleForm({ subjectId, kinds }: { subjectId: string; kinds: { key: string; label: string; desc: string }[] }) {
  const [s, run, pending] = useActionState(createModule.bind(null, subjectId), undefined);
  return (
    <Shell run={run} state={s} pending={pending} submit="Tạo mô-đun" cancel={`/gv/mon/${subjectId}`}>
      <div className="fld">
        <span className="lbl">Loại nội dung</span>
        <div className="ui-templates">
          {kinds.map((k, i) => (
            <label key={k.key} className="ui-tpl"><input type="radio" name="kind" value={k.key} defaultChecked={i === 0} /><span className="ui-tpl-body"><b>{k.label}</b><span className="vx-sm vx-muted">{k.desc}</span></span></label>
          ))}
        </div>
      </div>
      <L t="Tên mô-đun"><input name="title" required maxLength={100} className="vx-input" placeholder="Ví dụ: Nghe, Từ vựng Unit 1…" /></L>
    </Shell>
  );
}

export function CreateClassForm({ subjects, defaultSubject }: { subjects: { id: string; name: string }[]; defaultSubject?: string }) {
  const [s, run, pending] = useActionState(createClass, undefined);
  return (
    <Shell run={run} state={s} pending={pending} submit="Tạo lớp" cancel="/gv/lop">
      <L t="Tên lớp"><input name="name" required maxLength={100} className="vx-input" placeholder="Ví dụ: 10A1 — Học kỳ 1" autoFocus /></L>
      <L t="Môn học" hint="lớp sẽ làm bài của môn này">
        <select name="subject" className="vx-select" defaultValue={defaultSubject}>{subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      </L>
    </Shell>
  );
}

export function ImportCardsForm({ subjectId, moduleId }: { subjectId: string; moduleId: string }) {
  const [s, run, pending] = useActionState(importCards.bind(null, subjectId, moduleId), undefined);
  return (
    <Shell run={run} state={s} pending={pending} submit="Thêm các thẻ" cancel={`/gv/mon/${subjectId}/${moduleId}`}>
      <L t="Danh sách thẻ" hint="mỗi dòng một thẻ: mặt trước | mặt sau | gợi ý (tuỳ chọn)">
        <textarea name="text" required className="vx-textarea" style={{ minHeight: 220 }} placeholder={"reliable | đáng tin cậy | /rɪˈlaɪəbl/\n1010 | Lý Thái Tổ dời đô về Thăng Long"} />
      </L>
    </Shell>
  );
}

export function ImportTemplateForm({ subjectId, template, modules }: { subjectId: string; template: string; modules: { slug: string; title: string; desc: string; kind: string; count: string; imported: boolean }[] }) {
  const [state, run, pending] = useActionState(importTemplateModules.bind(null, subjectId), undefined);
  return (
    <Shell run={run} state={state} pending={pending} submit="Nhập mô-đun đã chọn" cancel={`/gv/mon/${subjectId}`}>
      <input type="hidden" name="template" value={template} />
      <fieldset className="vx-grid">
        <legend className="mb-3 font-semibold">Mô-đun có trong mẫu</legend>
        {modules.map((m) => (
          <label key={m.slug} className="ui-kind">
            <input type="checkbox" name="modules" value={m.slug} disabled={m.imported} />
            <b>{m.title}</b>
            <p className="vx-sm vx-muted">{m.kind} · {m.count}{m.imported && " · Đã nhập"}</p>
            <p className="vx-sm">{m.desc}</p>
          </label>
        ))}
      </fieldset>
    </Shell>
  );
}
