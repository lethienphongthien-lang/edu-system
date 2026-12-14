import { addStudents } from "@/actions/teacher";
import { AddStudents } from "@/components/ClassTools";
import { PageHeader } from "@/components/ui";
import { getClass } from "@/lib/owned";

export default async function AddStudentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { cls } = await getClass(id);
  return (
    <div className="ui-narrow">
      <PageHeader crumbs={[["Lớp học", "/gv/lop"], [cls.name, `/gv/lop/${id}`], ["Học sinh", `/gv/lop/${id}/hoc-sinh`], ["Thêm"]]} title="Thêm học sinh" sub="Cấp tài khoản đăng nhập bằng mã lớp, tên đăng nhập và mật khẩu." />
      <AddStudents code={cls.join_code} add={addStudents.bind(null, id)} backHref={`/gv/lop/${id}/hoc-sinh`} />
    </div>
  );
}
