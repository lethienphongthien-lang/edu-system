import Link from "next/link";
import { notFound } from "next/navigation";
import { requireLocalAdmin, type Role } from "@/lib/auth";
import { rows } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/nav";
import { btnDangerCls, btnPrimaryCls, btnSecondaryCls, Card, Hidden, Notice, Op, Title } from "@/components/ui";

type Account = { username: string; fullName: string; role: Role; active: boolean; borrowerId: string | null; cardCode: string | null };

export default async function AccountDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const path = "/quy-che/tai-khoan/" + encodeURIComponent(id);
  await requireLocalAdmin(path);
  const [account] = await rows<Account>(`SELECT a.username, a."fullName", a.role, a.active, a."borrowerId", b.code "cardCode"
    FROM library."LocalAccount" a LEFT JOIN library."BorrowerView" b ON b.id=a."borrowerId" WHERE a.id=$1`, [id]);
  if (!account) notFound();

  return (
    <div className="space-y-4">
      <Title description={account.username} right={<Link className={btnSecondaryCls} href="/quy-che/tai-khoan">Quay lại danh sách</Link>}>{account.fullName}</Title>
      <Notice ok={sp.ok} error={sp.error} />
      <Card title="Thông tin tài khoản">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div><dt className="text-sm text-slate-500">Vai trò</dt><dd>{ROLE_LABEL[account.role]}</dd></div>
          <div><dt className="text-sm text-slate-500">Trạng thái</dt><dd>{account.active ? "Hoạt động" : "Đã khóa"}</dd></div>
          {account.borrowerId && <div><dt className="text-sm text-slate-500">Mã thẻ bạn đọc</dt>
            <dd><Link className="text-orange-700 hover:underline" href={"/ban-doc/" + account.borrowerId}>{account.cardCode}</Link></dd>
          </div>}
        </dl>
        {account.role !== "ADMIN" && <Op op="toggleAccount" returnTo={path} className="mt-4 border-t pt-4">
          <Hidden name="id" value={id} /><Hidden name="state" value={account.active ? "disabled" : "active"} />
          <button className={account.active ? btnDangerCls : btnPrimaryCls}>{account.active ? "Khóa tài khoản" : "Mở khóa tài khoản"}</button>
        </Op>}
      </Card>
    </div>
  );
}
