import Link from "next/link";
import { requireLocalAdmin } from "@/lib/auth";
import { btnPrimaryCls, btnSecondaryCls, Card, Field, inputCls, Notice, Op, Title } from "@/components/ui";

export default async function NewAccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireLocalAdmin("/quy-che/tai-khoan/them");
  const { error } = await searchParams;
  return (
    <div className="space-y-4">
      <Title right={<Link className={btnSecondaryCls} href="/quy-che/tai-khoan">Quay lại danh sách</Link>}>Tạo tài khoản Thư viện</Title>
      <Notice error={error} />
      <Card mobile="flat">
        <Op op="createAccount" returnTo="/quy-che/tai-khoan/__ID__" errorTo="/quy-che/tai-khoan/them" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tên đăng nhập"><input name="username" className={inputCls} autoComplete="off" maxLength={80} required /></Field>
            <Field label="Họ tên"><input name="fullName" className={inputCls} required /></Field>
            <Field label="Vai trò"><select name="role" className={inputCls}><option value="LIBRARIAN">Thủ thư</option><option value="READER">Bạn đọc</option></select></Field>
            <Field label="Mã thẻ (bắt buộc với tài khoản bạn đọc)"><input name="borrower" className={inputCls} /></Field>
            <Field label="Mật khẩu (từ 12 ký tự)"><input name="password" type="password" className={inputCls} minLength={12} maxLength={72} autoComplete="new-password" required /></Field>
          </div>
          <button className={btnPrimaryCls}>Tạo tài khoản</button>
        </Op>
      </Card>
    </div>
  );
}
