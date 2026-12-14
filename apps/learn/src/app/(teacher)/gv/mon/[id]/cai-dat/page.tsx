import { deleteSubject, updateSubject } from "@/actions/teacher";
import { DeleteForm } from "@/components/ui";
import { SubjectSettings } from "@/components/SubjectSettings";
import { SubjectHead } from "../SubjectHead";
import { rows } from "@/lib/db";
import { getSubject } from "@/lib/owned";

export const dynamic = "force-dynamic";

export default async function SubjectSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { subject: s } = await getSubject(id);
  const quiz = await rows<{ id: string; title: string; visible: boolean; has_items: boolean }>("SELECT id, title, (config->>'visible') IS DISTINCT FROM 'false' AS visible, content <> '[]'::jsonb AS has_items FROM learn.module WHERE subject_id=$1 AND kind='quiz' ORDER BY position", [id]);
  return (
    <>
      <SubjectHead id={id} name={s.name} tagline={s.tagline} active="cai-dat" />
      <div>
        <SubjectSettings init={{ name: s.name, tagline: s.tagline, color: s.color, grading: s.grading, exam: s.exam }} quizModules={quiz} save={updateSubject.bind(null, id)} />
        <h2 className="ui-section">Vùng nguy hiểm</h2>
        <div className="vx-card"><p style={{ marginTop: 0 }}>Xoá môn học sẽ xoá toàn bộ nội dung, các lớp dùng môn này và kết quả của học sinh. Không thể khôi phục.</p>
          <DeleteForm action={deleteSubject.bind(null, id)} confirm={`Xoá môn “${s.name}” cùng các lớp và kết quả liên quan?`} label="Xoá môn học" /></div>
      </div>
    </>
  );
}
