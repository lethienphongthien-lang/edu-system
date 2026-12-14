import { notFound } from "next/navigation";
import { joinByQr } from "@/actions/auth";
import { ActionForm, Field } from "@/components/ActionForm";
import { AuthHead } from "@/components/AuthTabs";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Trang học sinh mở sau khi quét QR: chỉ cần điền tên. */
export default async function Join({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  const c = await one<{ name: string; join_open: boolean; subject: string }>(
    "SELECT c.name, c.join_open, s.name AS subject FROM learn.class c JOIN learn.subject s ON s.id=c.subject_id WHERE c.join_code=$1", [code]);
  if (!c) notFound();
  return (
    <>
      <AuthHead active={null} title={`Vào lớp ${c.name}`} sub={`Môn: ${c.subject}`} />
      {c.join_open ? (
        <ActionForm action={joinByQr} submit="Bắt đầu làm bài">
          <input type="hidden" name="code" value={code} />
          <Field label="Họ và tên của bạn" name="name" autoComplete="name" maxLength={80} />
          <p className="vx-sm vx-muted">Nhập đúng tên để giáo viên nhận ra kết quả của bạn.</p>
        </ActionForm>
      ) : <div className="vx-card">Lớp đang đóng. Hãy báo giáo viên mở lại.</div>}
    </>
  );
}
