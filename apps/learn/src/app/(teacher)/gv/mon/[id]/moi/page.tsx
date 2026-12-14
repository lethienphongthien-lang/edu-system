import { CreateModuleForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { KIND_DESC, KIND_LABEL, getSubject } from "@/lib/owned";

export default async function NewModule({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { subject: s } = await getSubject(id);
  const kinds = (Object.keys(KIND_LABEL) as (keyof typeof KIND_LABEL)[]).map((k) => ({ key: k, label: KIND_LABEL[k], desc: KIND_DESC[k] }));
  return (
    <div className="ui-narrow">
      <PageHeader crumbs={[["Môn học", "/gv/mon"], [s.name, `/gv/mon/${id}`], ["Thêm mô-đun"]]} title="Thêm mô-đun" sub="Chọn loại nội dung bạn muốn soạn." />
      <CreateModuleForm subjectId={id} kinds={kinds} />
    </div>
  );
}
