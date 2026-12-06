import Link from "next/link";
import { UserPlus } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { Tabs } from "@/components/tabs";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  Card,
  Empty,
  Hidden,
  Notice,
  Op,
  SearchBar,
  Table,
  Title,
} from "@/components/ui";
import { BorrowerFields } from "../borrower-fields";

type SP = { mode?: string; q?: string; error?: string };

export default async function NewBorrowerPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireManager("/ban-doc/them");
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim().slice(0, 100);
  const mode = sp.mode === "manual" ? "manual" : "directory";

  const directory =
    mode === "directory"
      ? await rows<{ id: string; code: string | null; fullName: string; className: string | null }>(
          `SELECT d.id, d.code, d."fullName", d."className"
            FROM library."DirectoryStudent" d
            WHERE d.active AND NOT EXISTS (SELECT 1 FROM library."Borrower" b WHERE b."studentId"=d.id)
              AND ($1='' OR concat_ws(' ',d.code,d."fullName",d."className") ILIKE '%'||$1||'%')
            ORDER BY d."className", d."fullName" LIMIT 25`,
          [q],
        )
      : [];

  return (
    <div className="space-y-4">
      <Title
        description="Cấp thẻ bạn đọc mới bằng cách liên kết học sinh từ Danh bạ trường hoặc tạo thẻ thủ công."
        right={
          <Link href="/ban-doc" className={btnSecondaryCls}>
            Quay lại danh sách
          </Link>
        }
      >
        Cấp thẻ bạn đọc
      </Title>

      <Notice error={sp.error} />

      <Tabs
        current={`/ban-doc/them?mode=${mode}`}
        items={[
          ["/ban-doc/them?mode=directory", "Cấp thẻ từ Danh bạ học sinh"],
          ["/ban-doc/them?mode=manual", "Cấp thẻ thủ công (Nhân sự / Ngoài trường)"],
        ]}
      />

      {mode === "directory" ? (
        <div className="space-y-4">
          <Card>
            <SearchBar action="/ban-doc/them" q={q} placeholder="Tìm học sinh theo mã học sinh, họ tên hoặc lớp...">
              <input type="hidden" name="mode" value="directory" />
            </SearchBar>
          </Card>

          {directory.length ? (
            <Table head={["Học sinh", "Mã học sinh", "Lớp", "Thao tác"]}>
              {directory.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium text-slate-900">{s.fullName}</td>
                  <td className="font-mono text-xs">{s.code ?? "—"}</td>
                  <td>{s.className ?? "—"}</td>
                  <td>
                    <Op op="linkStudent" returnTo="/ban-doc/__ID__" errorTo="/ban-doc/them?mode=directory">
                      <Hidden name="studentId" value={s.id} />
                      <button type="submit" className={btnPrimaryCls}>
                        <UserPlus className="size-4" />
                        Cấp thẻ
                      </button>
                    </Op>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <Card>
              <Empty
                message="Không có học sinh chưa cấp thẻ phù hợp trong Danh bạ."
                action={
                  <Link href="/ban-doc/them?mode=manual" className={btnSecondaryCls}>
                    Cấp thẻ thủ công
                  </Link>
                }
              />
            </Card>
          )}
        </div>
      ) : (
        <Card mobile="flat">
          <Op op="saveBorrower" returnTo="/ban-doc/__ID__" errorTo="/ban-doc/them?mode=manual" className="space-y-4">
            <BorrowerFields />
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <button type="submit" className={btnPrimaryCls}>
                Cấp thẻ bạn đọc
              </button>
              <Link href="/ban-doc" className={btnSecondaryCls}>
                Hủy
              </Link>
            </div>
          </Op>
        </Card>
      )}
    </div>
  );
}
