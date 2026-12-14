import { notFound } from "next/navigation";
import { saveItem } from "@/actions/teacher";
import { ItemEditor } from "@/components/ItemEditor";
import { PageHeader } from "@/components/ui";
import { getModule } from "@/lib/owned";

export const dynamic = "force-dynamic";

export default async function EditItem({ params }: { params: Promise<{ id: string; mid: string; iid: string }> }) {
  const { id, mid, iid } = await params;
  const { subject: s, module: m } = await getModule(id, mid);
  const item = (m.content as { id: string; title?: string; front?: string }[]).find((x) => x.id === iid);
  if (!item) notFound();
  const back = `/gv/mon/${id}/${mid}`;
  return (
    <>
      <PageHeader crumbs={[["Môn học", "/gv/mon"], [s.name, `/gv/mon/${id}`], [m.title, back], ["Sửa"]]} title={item.title ?? item.front ?? "Sửa"} />
      <ItemEditor mode="edit" kind={m.kind} initial={item} backHref={back} save={saveItem.bind(null, id, mid, iid)} />
    </>
  );
}
