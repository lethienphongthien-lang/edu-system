import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { rows } from "@/lib/db";
import { type Policy, policyFields } from "@/lib/policy";
import { btnPrimaryCls, btnSecondaryCls, Card, Field, Hidden, inputCls, kindLabel, Notice, Op, Title } from "@/components/ui";

export default async function EditPolicyPage({ params, searchParams }: {
  params: Promise<{ kind: string }>; searchParams: Promise<{ error?: string }>;
}) {
  const [{ kind }, { error }] = await Promise.all([params, searchParams]);
  const path = "/quy-che/" + encodeURIComponent(kind) + "/sua";
  await requireAdmin(path);
  const [policy] = await rows<Policy>('SELECT * FROM library."Policy" WHERE kind=$1', [kind.toUpperCase()]);
  if (!policy) notFound();

  return (
    <div className="space-y-4">
      <Title right={<Link className={btnSecondaryCls} href="/quy-che">Quay lại quy chế</Link>}>Chỉnh sửa quy chế · {kindLabel[policy.kind]}</Title>
      <Notice error={error} />
      <Card mobile="flat">
        <Op op="savePolicy" returnTo="/quy-che" errorTo={path} className="space-y-4">
          <Hidden name="kind" value={policy.kind} />
          <div className="grid gap-4 sm:grid-cols-2">
            {policyFields.map(({ key, label, min, max }) => <Field key={key} label={label}>
              <input className={inputCls} name={key} type="number" min={min} max={max} defaultValue={policy[key]} required />
            </Field>)}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="blockOverdue" defaultChecked={policy.blockOverdue} />
            Chặn mượn khi bạn đọc còn sách quá hạn
          </label>
          <button className={btnPrimaryCls}>Lưu quy chế</button>
        </Op>
      </Card>
    </div>
  );
}
