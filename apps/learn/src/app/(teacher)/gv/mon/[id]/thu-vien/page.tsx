import { ImportTemplateForm } from "@/components/forms";
import { Empty, PageHeader, Tabs } from "@/components/ui";
import { rows } from "@/lib/db";
import { getSubject, KIND_LABEL } from "@/lib/owned";
import { TEMPLATES } from "@/lib/templates";

export default async function TemplateLibrary({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ mon?: string }> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { subject } = await getSubject(id);
  const templates = TEMPLATES.filter((t) => t.subject);
  const template = templates.find((t) => t.key === query.mon) ?? templates[0];
  const imported = new Set((await rows<{ source: string | null }>("SELECT config->>'source' AS source FROM learn.module WHERE subject_id=$1", [id])).map((r) => r.source));
  const modules = template.subject!.modules.map((m) => ({
    slug: m.slug, title: m.title, desc: m.desc, kind: KIND_LABEL[m.kind],
    count: m.kind === "quiz" ? `${m.sets.reduce((n, set) => n + set.questions.length, 0)} câu hỏi`
      : m.kind === "flashcards" ? `${m.cards.length} thẻ` : `${m.tasks.length} đề`,
    imported: imported.has(`${template.key}:${m.slug}`),
  }));
  return (
    <>
      <PageHeader title="Thư viện học liệu" sub={`Chọn mô-đun để nhập vào ${subject.name}. Bạn có thể sửa trước khi hiện cho học sinh.`}
        crumbs={[["Môn học", "/gv/mon"], [subject.name, `/gv/mon/${id}`], ["Thư viện học liệu"]]} />
      <Tabs items={templates.map((t) => [t.key, t.label, `?mon=${t.key}`])} active={template.key} />
      {modules.every((m) => m.imported) ? <Empty title="Các mô-đun của mẫu này đã có trong môn hiện tại" />
        : <ImportTemplateForm key={template.key} subjectId={id} template={template.key} modules={modules} />}
    </>
  );
}
