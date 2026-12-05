import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth/session";
import { guestNext } from "@/lib/guest";
import { AuthHeader } from "@/components/layout/auth-header";
import { getT } from "@/lib/i18n/server";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { LoginForm } from "./login-form";

export async function generateMetadata() { return { title: (await getT())("common.login") }; }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const t = await getT();
  const user = await getCurrentAccount();
  const { next } = await searchParams;
  if (user) redirect(user.role === "GUEST" ? guestNext(next) : "/dashboard"); // khách đã đăng nhập không có Cổng quản lý để vào
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  return (
    <div className="w-full max-w-sm">
      <AuthHeader title={t("app.shell.schoolName")} subtitle={t("app.shell.union")} />
      <div className="rounded-lg border border-border bg-white p-6">
        <LoginForm next={safeNext} />
      </div>
      <p className="mt-4 text-center"><Link href="/" className="text-sm text-blue-100 hover:text-white hover:underline">{t("app.auth.backHome")}</Link></p>
      <div className="mt-3 flex justify-center"><LanguageSwitcher /></div>
    </div>
  );
}
