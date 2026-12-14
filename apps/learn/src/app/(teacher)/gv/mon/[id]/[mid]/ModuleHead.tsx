import { PageHeader, Tabs } from "@/components/ui";

export function ModuleHead({ sid, mid, subject, title, kind, active, actions }: { sid: string; mid: string; subject: string; title: string; kind: string; active: "danh-sach" | "cai-dat"; actions?: React.ReactNode }) {
  return (
    <>
      <PageHeader crumbs={[["Môn học", "/gv/mon"], [subject, `/gv/mon/${sid}`], [title, `/gv/mon/${sid}/${mid}`], ...(active === "cai-dat" ? [["Thông tin mô-đun"] as [string]] : [])]} title={title} sub={kind} actions={actions} />
      <Tabs active={active} items={[["danh-sach", "Nội dung", `/gv/mon/${sid}/${mid}`], ["cai-dat", "Thông tin mô-đun", `/gv/mon/${sid}/${mid}/cai-dat`]]} />
    </>
  );
}
