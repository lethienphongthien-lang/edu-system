import { Topbar } from "@/components/topbar";
import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/auth";
import { one } from "@/lib/db";
import { appOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

/** Trang chiếu lên máy chiếu: QR cỡ lớn + mã lớp để học sinh quét hoặc gõ. */
export default async function Projector({ params }: { params: Promise<{ id: string }> }) {
  const t = await requireTeacher();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await one<{ name: string; join_code: string; join_open: boolean }>("SELECT name, join_code, join_open FROM learn.class WHERE id=$1 AND teacher_id=$2", [id, t.id]);
  if (!c) notFound();
  const origin = await appOrigin();
  const svg = await QRCode.toString(`${origin}/j/${c.join_code}`, { type: "svg", margin: 2, width: 520 });
  return (
    <main className="vx-wrap"><Topbar crumbs={[[c.name, `/gv/lop/${id}/moi`], ["Chiếu mã QR"]]} />
    <div style={{ minHeight: "calc(100vh - 60px)", display: "grid", placeItems: "center", textAlign: "center", padding: "1.5rem" }}>
      <div>
        <h1 style={{ fontSize: "2.4rem", margin: 0 }}>{c.name}</h1>
        <p style={{ fontSize: "1.3rem" }}>{c.join_open ? "Quét mã QR rồi điền tên để vào làm bài" : "Lớp đang đóng, chưa nhận thêm học sinh"}</p>
        <div style={{ width: "min(70vh, 90vw)", margin: "0 auto", background: "#fff", borderRadius: 12 }} dangerouslySetInnerHTML={{ __html: svg.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"') }} />
        <p style={{ fontSize: "1.2rem", marginTop: "1rem" }}>Hoặc mở <b>{origin.replace(/^https?:\/\//, "")}/j/{c.join_code}</b></p>
        <p style={{ fontSize: "3rem", letterSpacing: ".3em", fontWeight: 800, margin: 0 }}>{c.join_code}</p>
      </div>
    </div></main>
  );
}
