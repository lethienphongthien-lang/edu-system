import Link from "next/link";
import { loginTeacher } from "@/actions/auth";
import { ActionForm, Field } from "@/components/ActionForm";
import { AuthHead } from "@/components/AuthTabs";

export default function Login() {
  return (
    <>
      <AuthHead active="login" title="Chào mừng trở lại" sub="Đăng nhập để quản lý môn học và lớp của bạn." />
      <ActionForm action={loginTeacher} submit="Đăng nhập">
        <Field label="Email hoặc tên đăng nhập" name="email" type="text" autoComplete="username" />
        <Field label="Mật khẩu" name="password" type="password" autoComplete="current-password" />
      </ActionForm>
      <p className="auth-foot">Chưa có tài khoản? <Link href="/dang-ky">Đăng ký miễn phí</Link></p>
    </>
  );
}
