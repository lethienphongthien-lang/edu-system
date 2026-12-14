import Link from "next/link";
import { loginStudent } from "@/actions/auth";
import { ActionForm, Field } from "@/components/ActionForm";
import { AuthHead } from "@/components/AuthTabs";

export default function StudentLogin() {
  return (
    <>
      <AuthHead active="student" title="Học sinh vào lớp" sub="Dùng tài khoản giáo viên cấp, hoặc quét mã QR trên bảng." />
      <ActionForm action={loginStudent} submit="Vào học">
        <Field label="Mã lớp" name="code" autoCapitalize="characters" maxLength={6} style={{ textTransform: "uppercase", letterSpacing: ".2em" }} />
        <Field label="Tên đăng nhập" name="username" autoComplete="username" autoCapitalize="none" />
        <Field label="Mật khẩu" name="password" type="password" autoComplete="current-password" />
      </ActionForm>
      <p className="auth-foot">Bạn là giáo viên? <Link href="/dang-nhap">Đăng nhập tại đây</Link></p>
    </>
  );
}
