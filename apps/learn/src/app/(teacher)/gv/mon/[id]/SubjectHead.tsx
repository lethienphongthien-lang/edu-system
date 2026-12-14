import { PageHeader, Tabs } from "@/components/ui";

export function SubjectHead({ id, name, tagline, active, actions }: { id: string; name: string; tagline?: string; active: "noi-dung" | "cai-dat"; actions?: React.ReactNode }) {
  return (
    <>
      <PageHeader crumbs={[["Môn học", "/gv/mon"], [name, `/gv/mon/${id}`], ...(active === "cai-dat" ? [["Cài đặt"] as [string]] : [])]} title={name} sub={tagline} actions={actions} />
      <Tabs active={active} items={[["noi-dung", "Nội dung", `/gv/mon/${id}`], ["cai-dat", "Cài đặt & thang điểm", `/gv/mon/${id}/cai-dat`]]} />
    </>
  );
}
