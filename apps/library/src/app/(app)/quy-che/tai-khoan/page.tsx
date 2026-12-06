import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireLocalAdmin, type Role } from "@/lib/auth";
import { rows } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/nav";
import { Pagination } from "@/components/pagination";
import { btnPrimaryCls, btnSecondaryCls, Card, Empty, Notice, SearchBar, Table, Title } from "@/components/ui";

type Search = { q?: string; page?: string; ok?: string; error?: string };
type Account = { id: string; username: string; fullName: string; role: Role; active: boolean };

export default async function AccountsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireLocalAdmin("/quy-che/tai-khoan");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const value = Number(sp.page);
  const page = Number.isInteger(value) ? Math.min(Math.max(value, 1), 10000) : 1;
  const accounts = await rows<Account>(`SELECT id, username, "fullName", role, active
    FROM library."LocalAccount" WHERE ($1='' OR concat_ws(' ',username,"fullName") ILIKE '%'||$1||'%')
    ORDER BY username,id LIMIT 31 OFFSET $2`, [q, (page - 1) * 30]);

  return (
    <div className="space-y-4">
      <Title right={<Link href="/quy-che/tai-khoan/them" className={btnPrimaryCls}><UserPlus className="size-4" /> Tạo tài khoản</Link>}>
        Tài khoản Thư viện
      </Title>
      <Notice ok={sp.ok} error={sp.error} />
      <Card><SearchBar action="/quy-che/tai-khoan" q={q} placeholder="Tên đăng nhập hoặc họ tên" /></Card>
      {accounts.length ? (
        <Table head={["Tên đăng nhập", "Họ tên", "Vai trò", "Trạng thái", "Thao tác"]}>
          {accounts.slice(0, 30).map((account) => <tr key={account.id}>
            <td className="font-mono">{account.username}</td><td>{account.fullName}</td>
            <td>{ROLE_LABEL[account.role]}</td><td>{account.active ? "Hoạt động" : "Đã khóa"}</td>
            <td><Link data-row className={btnSecondaryCls} href={"/quy-che/tai-khoan/" + account.id}>Chi tiết</Link></td>
          </tr>)}
        </Table>
      ) : <Card><Empty message="Không tìm thấy tài khoản." /></Card>}
      <Pagination page={page} hasNext={accounts.length > 30} path="/quy-che/tai-khoan" params={{ q: q || undefined }} />
    </div>
  );
}
