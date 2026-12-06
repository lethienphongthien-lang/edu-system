import Link from "next/link";
import { FileDown } from "lucide-react";
import { requireManager } from "@/lib/auth";
import { OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import { Badge, btnSecondaryCls, Card, dateShort, Empty, fmtNumber, Table, Title } from "@/components/ui";

type Overdue = { id: string; code: string; name: string; className: string | null; due: Date; days: number; books: number };

export default async function ReportsPage() {
  await requireManager("/bao-cao");
  const [late, stock, popular] = await Promise.all([
    rows<Overdue>(
      `SELECT l.id, coalesce(l."loanCode", l.id) code, b.name, b."className", l."dueDate" due,
        greatest(1, (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date -
          ((l."dueDate" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) days,
        count(i.id)::int books
      FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      JOIN library."LibraryLoanItem" i ON i."loanId"=l.id AND i.status IN ('BORROWED','OVERDUE')
      WHERE l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC'
      GROUP BY l.id,b.name,b."className" ORDER BY l."dueDate",l.id LIMIT 100`,
    ),
    rows<{ status: string; count: number }>(`SELECT status, count(*)::int count
      FROM library."LibraryBookCopy" GROUP BY status ORDER BY count DESC,status`),
    rows<{ id: string; title: string; count: number }>(`SELECT t.id, t.title, count(*)::int count
      FROM library."LibraryLoanItem" i JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId"
      JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" WHERE i."createdAt">=(now() AT TIME ZONE 'UTC')-interval '90 days'
      GROUP BY t.id ORDER BY count DESC,t.title,t.id LIMIT 8`),
  ]);
  return (
    <div className="space-y-4">
      <Title right={<a className={btnSecondaryCls} href="/api/export?kind=loans"><FileDown className="size-4" /> Sổ mượn trả CSV</a>}>
        Báo cáo thư viện
      </Title>
      <Card title="Phiếu mượn quá hạn" action={<a className={btnSecondaryCls} href="/api/export?kind=overdue"><FileDown className="size-4" /> CSV quá hạn</a>}>
        {late.length ? <Table bare head={["Phiếu mượn", "Bạn đọc", "Lớp / đơn vị", "Hạn trả", "Quá hạn", "Chưa trả"]}>
          {late.map((loan) => <tr key={loan.id}>
            <td><Link data-row className="font-mono text-orange-700 hover:underline" href={"/phieu-muon/" + loan.id}>{loan.code}</Link></td>
            <td>{loan.name}</td><td>{loan.className ?? "—"}</td><td>{dateShort(loan.due)}</td>
            <td>{loan.days} ngày</td><td>{loan.books} cuốn</td>
          </tr>)}
        </Table> : <Empty message="Hiện không có phiếu quá hạn." />}
        {late.length === 100 && <p className="mt-3 text-sm text-slate-500">Hiển thị tối đa 100 phiếu. Tải CSV để xem danh sách đầy đủ.</p>}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Tình trạng kho" action={<a className={btnSecondaryCls} href="/api/export?kind=copies"><FileDown className="size-4" /> CSV bản sao</a>}>
          {stock.length ? <Table bare head={["Trạng thái", "Bản sao"]}>
            {stock.map((row) => <tr key={row.status}><td><Badge code={row.status} /></td><td>{fmtNumber(row.count)}</td></tr>)}
          </Table> : <Empty message="Kho chưa có bản sao." />}
        </Card>
        <Card title="Đầu sách được mượn nhiều trong 90 ngày">
          {popular.length ? <Table bare head={["Nhan đề", "Lượt mượn"]}>
            {popular.map((book) => <tr key={book.id}>
              <td><Link data-row className="text-orange-700 hover:underline" href={"/dau-sach/" + book.id}>{book.title}</Link></td><td>{fmtNumber(book.count)}</td>
            </tr>)}
          </Table> : <Empty message="Chưa phát sinh lượt mượn." />}
        </Card>
      </div>
    </div>
  );
}
