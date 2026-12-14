import { deleteClass, updateClass } from "@/actions/teacher";
import { RenameClass } from "@/components/ClassTools";
import { DeleteForm } from "@/components/ui";
import { getClass } from "@/lib/owned";
import { ClassHead } from "../ClassHead";

export const dynamic = "force-dynamic";

export default async function ClassSettings({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { cls } = await getClass(id);
  return (
    <>
      <ClassHead id={id} name={cls.name} subject={cls.subject} code={cls.join_code} active="cai-dat" />
      <div>
        <RenameClass name={cls.name} save={updateClass.bind(null, id)} />
        <h2 className="ui-section">Vùng nguy hiểm</h2>
        <div className="vx-card"><p style={{ marginTop: 0 }}>Xoá lớp sẽ xoá toàn bộ học sinh và kết quả của lớp này. Không thể khôi phục.</p>
          <DeleteForm action={deleteClass.bind(null, id)} confirm={`Xoá lớp “${cls.name}” cùng học sinh và kết quả?`} label="Xoá lớp" /></div>
      </div>
    </>
  );
}
