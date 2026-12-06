import Link from "next/link";
import { requireManager } from "@/lib/auth";
import { rows } from "@/lib/db";
import { btnPrimaryCls, btnSecondaryCls, Card, Empty, Field, Hidden, inputCls, Notice, Op, SearchBar, Table, Title } from "@/components/ui";

type Search = { q?: string; titleId?: string; error?: string };
type TitleOption = { id: string; title: string; code: string | null; author: string | null };

export default async function NewHoldPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireManager("/dat-truoc/them");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const id = typeof sp.titleId === "string" ? sp.titleId.trim().slice(0, 100) : "";
  const [selected, options] = await Promise.all([
    id ? rows<TitleOption>('SELECT id,title,code,author FROM library."LibraryBookTitle" WHERE id=$1', [id]) : [],
    id ? [] : rows<TitleOption>(
      `SELECT t.id,t.title,t.code,t.author FROM library."LibraryBookTitle" t
       WHERE ($1 = '' OR concat_ws(' ',t.title,t.code,t.author,t.isbn) ILIKE '%' || $1 || '%')
       AND EXISTS (SELECT 1 FROM library."LibraryBookCopy" c WHERE c."bookTitleId"=t.id AND c.status IN ('AVAILABLE','BORROWED'))
       ORDER BY t.title,t.id LIMIT 25`, [q],
    ),
  ]);
  const [book] = selected;
  return (
    <div className="space-y-4">
      <Title right={<Link className={btnSecondaryCls} href="/dat-truoc">Quay lại danh sách</Link>}>Tạo lượt đặt trước</Title>
      <Notice error={sp.error} />
      {book ? (
        <Card title={book.title} action={<Link className={btnSecondaryCls} href="/dat-truoc/them">Đổi đầu sách</Link>}>
          <Op op="hold" returnTo="/dat-truoc" errorTo={"/dat-truoc/them?titleId=" + encodeURIComponent(book.id)} className="space-y-4">
            <Hidden name="titleId" value={book.id} />
            <Field label="Mã thẻ bạn đọc hoặc mã học sinh"><input name="borrower" className={inputCls} required autoFocus /></Field>
            <button className={btnPrimaryCls}>Xác nhận đặt trước</button>
          </Op>
        </Card>
      ) : id ? (
        <Card><Empty message="Không tìm thấy đầu sách đã chọn." action={<Link className={btnSecondaryCls} href="/dat-truoc/them">Tìm đầu sách</Link>} /></Card>
      ) : (
        <Card title="Chọn đầu sách">
          <SearchBar action="/dat-truoc/them" q={q} placeholder="Nhan đề, tác giả, ISBN hoặc mã đầu sách" />
          {options.length ? <div className="mt-4"><Table bare head={["Nhan đề", "Tác giả", "Mã đầu sách", "Thao tác"]}>
            {options.map((option) => <tr key={option.id}>
              <td className="font-medium">{option.title}</td><td>{option.author ?? "—"}</td><td>{option.code ?? "—"}</td>
              <td><Link data-row className={btnSecondaryCls} href={"/dat-truoc/them?titleId=" + encodeURIComponent(option.id)}>Chọn</Link></td>
            </tr>)}
          </Table></div> : <Empty message="Không tìm thấy đầu sách có thể đặt trước." />}
        </Card>
      )}
    </div>
  );
}
