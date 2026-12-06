import { headers } from "next/headers";
import { allowsLocalAccounts, requireViewer } from "@/lib/auth";
import { externalAppLinks, getSchool } from "@/lib/school";
import { Shell } from "@/components/layout/shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [viewer, brand, showLocalAccounts] = await Promise.all([
    headers().then((requestHeaders) => requireViewer(requestHeaders.get("x-library-path") ?? "/")),
    getSchool(),
    allowsLocalAccounts(),
  ]);

  return (
    <Shell
      role={viewer.role}
      userName={viewer.name}
      schoolName={brand.schoolName}
      logoUrl={brand.logoUrl}
      showLocalAccounts={showLocalAccounts}
      appLinks={externalAppLinks()}
    >
      {children}
    </Shell>
  );
}
