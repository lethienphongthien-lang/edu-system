import { notFound } from "next/navigation";
import { ImportCardsForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { getModule } from "@/lib/owned";

export default async function ImportPage({ params }: { params: Promise<{ id: string; mid: string }> }) {
  const { id, mid } = await params;
  const { subject: s, module: m } = await getModule(id, mid);
  if (m.kind !== "flashcards") notFound();
  return (
    <div className="ui-narrow">
      <PageHeader crumbs={[["Môn học", "/gv/mon"], [s.name, `/gv/mon/${id}`], [m.title, `/gv/mon/${id}/${mid}`], ["Nhập hàng loạt"]]} title="Nhập nhiều thẻ cùng lúc" />
      <ImportCardsForm subjectId={id} moduleId={mid} />
    </div>
  );
}
