import Link from "next/link";
import { allowsLocalAccounts, requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { type Policy, policyFields } from "@/lib/policy";
import { btnSecondaryCls, Card, kindLabel, Notice, Title } from "@/components/ui";

export default async function PoliciesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const viewer = await requireManager("/quy-che");
  const [sp, policies, localAccounts] = await Promise.all([
    searchParams,
    rows<Policy>('SELECT * FROM library."Policy" ORDER BY kind DESC'),
    viewer.role === "ADMIN" && allowsLocalAccounts(),
  ]);
  return (
    <div className="space-y-4">
      <Title right={localAccounts && <Link className={btnSecondaryCls} href="/quy-che/tai-khoan">Quản lý tài khoản</Link>}>Quy chế mượn trả</Title>
      <Notice ok={sp.ok} error={sp.error} />
      <div className="grid gap-4 lg:grid-cols-3">
        {policies.map((policy) => <Card key={policy.kind} title={kindLabel[policy.kind]}
          action={viewer.role === "ADMIN" && <Link className={btnSecondaryCls} href={"/quy-che/" + policy.kind.toLowerCase() + "/sua"}>Chỉnh sửa</Link>}>
          <dl className="divide-y text-sm">
            {policyFields.map(({ key, label }) => <div key={key} className="flex items-baseline justify-between gap-3 py-2">
              <dt className="text-slate-600">{label}</dt><dd className="font-semibold tabular-nums">{policy[key]}</dd>
            </div>)}
            <div className="flex items-baseline justify-between gap-3 py-2">
              <dt className="text-slate-600">Chặn mượn khi quá hạn</dt><dd className="font-semibold">{policy.blockOverdue ? "Có" : "Không"}</dd>
            </div>
          </dl>
        </Card>)}
      </div>
    </div>
  );
}
