import Link from "next/link";
import QRCode from "qrcode";
import { setJoinOpen } from "@/actions/teacher";
import { Flash } from "@/components/ui";
import { appOrigin } from "@/lib/origin";
import { getClass } from "@/lib/owned";
import { ClassHead } from "../ClassHead";

export const dynamic = "force-dynamic";

export default async function InvitePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { id } = await params;
  const [{ cls }, q] = await Promise.all([getClass(id), searchParams]);
  const origin = await appOrigin();
  const link = `${origin}/j/${cls.join_code}`;
  const svg = await QRCode.toString(link, { type: "svg", margin: 1, width: 240 });
  return (
    <>
      <ClassHead id={id} name={cls.name} subject={cls.subject} code={cls.join_code} active="moi" actions={<Link className="vx-btn" href={`/gv/lop/${id}/chieu`} target="_blank">Chiếu lên màn hình</Link>} />
      <Flash ok={q.ok} />
      <div className="vx-split">
        <div className="vx-card" style={{ textAlign: "center" }}>
          <div style={{ width: "min(100%, 240px)", margin: "0 auto", background: "#fff", borderRadius: 8 }} dangerouslySetInnerHTML={{ __html: svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"') }} />
          <p style={{ fontSize: "2rem", letterSpacing: ".3em", fontWeight: 800, margin: ".75rem 0 0" }}>{cls.join_code}</p>
          <p className="vx-sm vx-muted" style={{ wordBreak: "break-all", margin: ".25rem 0 0" }}>{link}</p>
        </div>
        <div className="vx-card">
          <h3 style={{ marginTop: 0 }}>Cách mời học sinh</h3>
          <ol style={{ paddingLeft: "1.2rem", lineHeight: 1.8, listStyleType: "decimal" }}>
            <li>Bấm <b>Chiếu lên màn hình</b> để hiện mã QR cỡ lớn.</li>
            <li>Học sinh quét mã bằng điện thoại, điền họ tên rồi làm bài.</li>
            <li>Hoặc gửi đường link ở bên cạnh qua nhóm lớp.</li>
          </ol>
          <hr />
          <p><b>Trạng thái:</b> {cls.join_open ? <span className="vx-ok">Đang nhận học sinh mới</span> : <span style={{ color: "#dc2626", fontWeight: 600 }}>Đã đóng, QR không nhận thêm</span>}</p>
          <form action={setJoinOpen.bind(null, id, !cls.join_open)}><button type="submit" className="vx-btn ghost">{cls.join_open ? "Đóng nhận học sinh" : "Mở nhận học sinh"}</button></form>
          <p className="vx-sm vx-muted">Nên đóng sau khi cả lớp đã vào để người ngoài không tham gia được.</p>
          <p className="vx-sm">Muốn cấp tài khoản có mật khẩu? <Link href={`/gv/lop/${id}/hoc-sinh/them`}>Thêm học sinh</Link></p>
        </div>
      </div>
    </>
  );
}
