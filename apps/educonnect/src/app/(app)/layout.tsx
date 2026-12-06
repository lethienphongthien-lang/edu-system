import { redirect } from "next/navigation";
import { appLinksFor } from "@edu/utils";
import { getMe } from "@/lib/guard";
import { libraryAppUrl } from "@/lib/library-app";
import { getSchoolSetting } from "@/lib/school-setting";
import { Shell } from "@/components/layout/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // đọc phiên và cấu hình trường song song (tiết kiệm một lượt chờ CSDL)
  const [me, brand] = await Promise.all([getMe(), getSchoolSetting()]);
  if (!me) redirect("/login");
  const appLinks = appLinksFor("educonnect", {
    doan: process.env.DOAN_URL,
    dashboard: process.env.DASHBOARD_URL,
    library: process.env.LIBRARY_URL,
  });
  return (
    <Shell roles={me.roles} userName={me.name} name={brand.schoolName} logo={brand.logoUrl ?? ""} mustChange={me.mustChangePwd} showOnboarding={!me.onboarded} libraryUrl={libraryAppUrl()} appLinks={appLinks}>
      {children}
    </Shell>
  );
}
