import { addItem } from "@/actions/teacher";
import { ItemEditor } from "@/components/ItemEditor";
import { blankItem } from "@/lib/blank";
import { PageHeader } from "@/components/ui";
import { KIND_LABEL, getModule } from "@/lib/owned";

const TITLE = { quiz: "Thêm đề trắc nghiệm", writing: "Thêm đề viết", speaking: "Thêm đề nói", flashcards: "Thêm thẻ" } as const;

export default async function NewItem({ params }: { params: Promise<{ id: string; mid: string }> }) {
  const { id, mid } = await params;
  const { subject: s, module: m } = await getModule(id, mid);
  const back = `/gv/mon/${id}/${mid}`;
  return (
    <>
      <PageHeader crumbs={[["Môn học", "/gv/mon"], [s.name, `/gv/mon/${id}`], [m.title, back], ["Thêm mới"]]} title={TITLE[m.kind]} sub={KIND_LABEL[m.kind]} />
      <ItemEditor mode="add" kind={m.kind} initial={blankItem(m.kind)} backHref={back} save={addItem.bind(null, id, mid)} />
    </>
  );
}
