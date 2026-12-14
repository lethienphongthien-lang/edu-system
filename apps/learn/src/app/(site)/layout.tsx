import { logout } from "@/actions/auth";
import { Footer, Navbar } from "@/components/Shell";
import { getViewer } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  return (
    <>
      <Navbar viewer={v ? { kind: v.kind, name: v.name } : null} logoutAction={logout} />
      <div className="main-wrapper">{children}</div>
      <Footer />
    </>
  );
}
