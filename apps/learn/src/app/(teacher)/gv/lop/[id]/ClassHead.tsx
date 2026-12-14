import Link from "next/link";
import type { Crumb } from "@/components/topbar";
import { PageHeader, Tabs } from "@/components/ui";

const labels = {
  diem: "Bảng điểm",
  "hoc-sinh": "Học sinh",
  "bai-nop": "Bài nộp",
  moi: "Mời tham gia (QR)",
  "cai-dat": "Cài đặt",
};

export function ClassHead({ id, name, subject, code, active, actions }: { id: string; name: string; subject: string; code: string; active: keyof typeof labels; actions?: React.ReactNode }) {
  const home = `/gv/lop/${id}`;
  const crumbs: Crumb[] = [["Lớp học", "/gv/lop"], [name, home]];
  if (active !== "diem") crumbs.push([labels[active]]);

  return (
    <>
      <PageHeader crumbs={crumbs} title={name} sub={`Môn ${subject} · Mã lớp ${code}`} actions={actions ?? <Link className="vx-btn ghost" href={`${home}/moi`}>Mời học sinh</Link>} />
      <Tabs active={active} items={Object.entries(labels).map(([key, label]) => [key, label, key === "diem" ? home : `${home}/${key}`])} />
    </>
  );
}
