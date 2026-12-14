import Link from "next/link";
import { deleteStudent, resetStudentPassword } from "@/actions/teacher";
import { ResetButton } from "@/components/ClassTools";
import { DeleteForm, Empty, Flash } from "@/components/ui";
import { rows } from "@/lib/db";
import { getClass } from "@/lib/owned";
import { ClassHead } from "../ClassHead";

export const dynamic = "force-dynamic";

export default async function ClassStudents({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { id } = await params;
  const [{ cls }, q] = await Promise.all([getClass(id), searchParams]);
  const students = await rows<{ id: string; full_name: string; username: string | null; last: Date | null; n: number }>(
    `SELECT s.id, s.full_name, s.username, (SELECT max(created_at) FROM learn.attempt a WHERE a.student_id=s.id) AS last, (SELECT count(*)::int FROM learn.attempt a WHERE a.student_id=s.id) AS n
     FROM learn.student s WHERE s.class_id=$1 ORDER BY s.full_name`, [id]);
  return (
    <>
      <ClassHead id={id} name={cls.name} subject={cls.subject} code={cls.join_code} active="hoc-sinh" actions={<Link className="vx-btn" href={`/gv/lop/${id}/hoc-sinh/them`}>+ Thêm học sinh</Link>} />
      <Flash ok={q.ok} />
      {students.length === 0 ? <Empty title="Lớp chưa có học sinh" action={<Link className="vx-btn" href={`/gv/lop/${id}/hoc-sinh/them`}>Thêm học sinh</Link>}>Bạn có thể cấp tài khoản cho từng học sinh, hoặc cho học sinh tự vào bằng mã QR.</Empty> : (
        <div className="vx-card" style={{ overflowX: "auto" }}><table className="vx-table"><thead><tr><th>Họ tên</th><th>Đăng nhập</th><th>Bài làm</th><th>Gần nhất</th><th></th></tr></thead><tbody>
          {students.map((s) => (
            <tr key={s.id}><td>{s.full_name}</td>
              <td>{s.username ? <code>{s.username}</code> : <span className="vx-tag">Vào bằng QR</span>}</td>
              <td>{s.n}</td><td className="vx-sm vx-muted">{s.last ? s.last.toLocaleString("vi-VN") : "–"}</td>
              <td><div className="vx-row" style={{ justifyContent: "flex-end" }}>
                {s.username && <ResetButton studentId={s.id} reset={resetStudentPassword.bind(null, id)} />}
                <DeleteForm small action={deleteStudent.bind(null, id, s.id)} confirm={`Xoá học sinh ${s.full_name} và toàn bộ kết quả?`} /></div></td></tr>
          ))}
        </tbody></table></div>
      )}
    </>
  );
}
