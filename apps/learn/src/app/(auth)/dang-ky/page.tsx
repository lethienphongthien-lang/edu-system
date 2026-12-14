import Link from "next/link";
import { registerTeacher } from "@/actions/auth";
import { ActionForm, Field } from "@/components/ActionForm";
import { AuthHead } from "@/components/AuthTabs";

export default function Register() {
  return (
    <>
      <AuthHead active="register" title="Tạo tài khoản giáo viên" sub="Miễn phí 1 môn, 1 lớp, 30 học sinh. Nâng cấp khi cần." />
      <ActionForm action={registerTeacher} submit="Tạo tài khoản">
        <Field label="Họ và tên" name="name" autoComplete="name" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Mật khẩu (từ 8 ký tự)" name="password" type="password" minLength={8} autoComplete="new-password" />
      </ActionForm>
      <p className="auth-foot">Đã có tài khoản? <Link href="/dang-nhap">Đăng nhập</Link></p>
    </>
  );
}
