import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAccount } from "@/lib/auth/session";
import { guestNext } from "@/lib/guest";
import { AuthHeader } from "@/components/layout/auth-header";
import { RegisterForm } from "./register-form";

export async function generateMetadata() { return { title: "Đăng ký tài khoản khách" }; }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentAccount();
  if (user) redirect(user.role === "GUEST" ? guestNext(next) : "/dashboard");
  return (
    <div className="w-full max-w-sm">
      <AuthHeader title="Đăng ký tài khoản khách" subtitle="Dành cho người ngoài trường" />
      <div className="rounded-lg border border-border bg-white p-6">
        <p className="mb-4 text-[13px] text-slate-600">Tài khoản khách dùng để chơi trò chơi, ôn thi bằng lái xe và gửi tâm sự tư vấn tâm lý riêng tư. Không cần email. Học sinh và đoàn viên dùng tài khoản do trường cấp, không đăng ký ở đây.</p>
        <RegisterForm next={next ?? ""} />
      </div>
      <p className="mt-4 text-center text-sm text-blue-100">Đã có tài khoản? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-white underline">Đăng nhập</Link> · <Link href="/" className="hover:text-white hover:underline">Về trang chủ</Link></p>
    </div>
  );
}
