import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { btnPrimaryCls, btnSecondaryCls, Card, Field, inputCls, Notice, Op, Title } from "@/components/ui";

export default async function NewInventoryPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireManager("/kiem-ke/them");
  const [{ error }, [open]] = await Promise.all([
    searchParams,
    rows<{ id: string; label: string }>('SELECT id,label FROM library."Inventory" WHERE "closedAt" IS NULL'),
  ]);
  return (
    <div className="space-y-4">
      <Title right={<Link className={btnSecondaryCls} href="/kiem-ke">Quay lại danh sách</Link>}>Mở đợt kiểm kê</Title>
      <Notice error={error} />
      <Card mobile="flat">{open ? (
        <Link href={"/kiem-ke/" + open.id} className={btnPrimaryCls}>Tiếp tục {open.label}</Link>
      ) : (
        <Op op="startInventory" returnTo="/kiem-ke/__ID__" errorTo="/kiem-ke/them" className="space-y-4">
          <Field label="Tên đợt kiểm kê"><input name="label" className={inputCls} required autoFocus /></Field>
          <button className={btnPrimaryCls}>Mở đợt kiểm kê</button>
        </Op>
      )}</Card>
    </div>
  );
}
