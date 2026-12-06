import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, Barcode, BookOpen, CalendarClock, ClipboardList, FileDown, Layers, Plus, ScanBarcode, Search, Users } from "lucide-react";
import { allowsLocalAccounts, canManage, type Viewer } from "@/lib/auth";
import { catalog, COPY_STATES, OPEN_LOANS } from "@/lib/circulation";
import { rows } from "@/lib/db";
import { Badge, dateShort, Disposition, Empty, Field, fmtNumber, Hidden, kindLabel, Op, Pager, Panel, SearchForm, stateLabel, Table } from "./components";

export async function Overview() {
  const [[count], recent, due] = await Promise.all([
    rows<{ titles:number; copies:number; open:number; overdue:number }>(`SELECT (SELECT count(*)::int FROM library."LibraryBookTitle") titles,
      (SELECT count(*)::int FROM library."LibraryBookCopy" WHERE status <> 'WITHDRAWN') copies,
      (SELECT count(*)::int FROM library."LibraryLoan" WHERE status IN ${OPEN_LOANS}) open,
      (SELECT count(*)::int FROM library."LibraryLoan" WHERE status IN ${OPEN_LOANS} AND "dueDate"<now() AT TIME ZONE 'UTC') overdue`),
    rows<{ id:number; action:string; detail:string | null; createdAt:Date }>(`SELECT id,action,detail,"createdAt" FROM library."Activity" ORDER BY id DESC LIMIT 7`),
    rows<{ id:string; loanCode:string | null; name:string; dueDate:Date; overdue:boolean }>(`SELECT l.id,l."loanCode",b.name,l."dueDate",l."dueDate"<now() AT TIME ZONE 'UTC' AS overdue
      FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      WHERE l.status IN ${OPEN_LOANS} ORDER BY l."dueDate" LIMIT 8`),
  ]);
  const actionName: Record<string,string> = { CHECKOUT:"Cho mượn",CHECKIN:"Nhận trả",LOST:"Báo mất",RENEW:"Gia hạn",ACCESSION:"Nhập kho",CATALOG_ADD:"Thêm đầu sách",CATALOG_EDIT:"Sửa đầu sách",BORROWER_ADD:"Cấp thẻ",BORROWER_LINK:"Liên kết Danh bạ",BORROWER_EDIT:"Cập nhật thẻ",HOLD:"Đặt trước",CANCEL_HOLD:"Hủy đặt trước",POLICY:"Cập nhật quy chế",ACCOUNT_ADD:"Tạo tài khoản",COPY_STATE:"Đổi trạng thái sách",INVENTORY_OPEN:"Mở kiểm kê",INVENTORY_CLOSE:"Đóng kiểm kê" };
  return <>
    <section className="hero"><div className="hero-title"><span className="hero-icon"><BookOpen size={25}/></span><div><h2>Quầy mượn trả</h2><p>Quét mã thẻ bạn đọc và mã vạch sách để lập phiếu.</p></div></div>
      <div className="actions"><Link className="button primary" href="/?tab=circulation#checkout"><ArrowUpFromLine size={16}/> Cho mượn</Link><Link className="button" href="/?tab=circulation#checkin"><ArrowDownToLine size={16}/> Nhận trả</Link></div>
    </section>
    <section className="metrics">{([["Đầu sách",count.titles,BookOpen,"catalog"],["Bản sao trong kho",count.copies,Layers,"copies"],["Phiếu đang mở",count.open,ClipboardList,"loans"],["Phiếu quá hạn",count.overdue,CalendarClock,"reports"]] as const).map(([label,n,Icon,target]) =>
      <Link className={`metric ${target==="reports" ? "warn" : ""}`} href={`/?tab=${target}`} key={target}><span className="metric-icon"><Icon size={19}/></span><div><strong>{fmtNumber(n)}</strong><small>{label}</small></div></Link>)}</section>
    <div className="grid2"><Panel title="Sắp đến hạn và quá hạn" action={<Link href="/?tab=reports">Xem báo cáo</Link>}>
      {due.length ? <Table labels={["Phiếu mượn","Bạn đọc","Hạn trả"]}>{due.map(item=><tr key={item.id}><td><code>{item.loanCode??"—"}</code></td><td>{item.name}</td><td>{dateShort(item.dueDate)}{item.overdue && <small><Badge code="OVERDUE"/></small>}</td></tr>)}</Table> : <Empty message="Chưa có phiếu mượn đang mở."/>}
    </Panel><Panel title="Nhật ký gần đây">{recent.length ? <ul className="list">{recent.map(event=><li key={event.id}><strong>{actionName[event.action]??event.action}</strong>{event.detail && <small>{event.detail}</small>}<time>{dateShort(event.createdAt)}</time></li>)}</ul> : <Empty message="Hoạt động mượn trả và quản lý kho sẽ hiện ở đây."/>}</Panel></div>
  </>;
}

function TitleForm({ item }: { item?: Awaited<ReturnType<typeof catalog>>[number] }) {
  return <Op op="saveTitle" tab="catalog" className="form-grid">
    {item && <Hidden name="id" value={item.id}/>}
    <Field label="Nhan đề"><input name="title" defaultValue={item?.title} required/></Field>
    <Field label="Tác giả"><input name="author" defaultValue={item?.author??""}/></Field>
    <Field label="Mã đầu sách"><input name="code" defaultValue={item?.code??""}/></Field>
    <Field label="ISBN"><input name="isbn" defaultValue={item?.isbn??""}/></Field>
    <Field label="Nhà xuất bản"><input name="publisher" defaultValue={item?.publisher??""}/></Field>
    <Field label="Năm xuất bản"><input name="publishYear" type="number" min="1000" defaultValue={item?.publishYear??""}/></Field>
    <Field label="Thể loại"><input name="category" defaultValue={item?.category??""}/></Field>
    <Field label="Ký hiệu phân loại / DDC"><input name="classification" defaultValue={item?.classification??""}/></Field>
    <Field label="Vị trí kệ"><input name="shelfLocation" defaultValue={item?.shelfLocation??""}/></Field>
    <Field label="Ngôn ngữ"><input name="language" defaultValue={item?.language??""}/></Field>
    <label className="span2">Ghi chú biên mục<textarea name="description" defaultValue={item?.description??""}/></label>
    <div><button className="button primary">{item ? "Lưu đầu sách" : "Thêm đầu sách"}</button></div>
  </Op>;
}
export async function Catalog({ q, page, manage, add }: { q:string; page:number; manage:boolean; add:boolean }) {
  const data = await catalog(q,page);
  return <>
    <Panel title="Tìm trong kho" action={manage && <Link className="button primary" href="/?tab=catalog&add=1"><Plus size={16}/> Thêm đầu sách</Link>}>
      <SearchForm tab="catalog" q={q} placeholder="Nhan đề, tác giả, ISBN hoặc mã vạch"/>
    </Panel>
    {manage && add && <Panel title="Biên mục đầu sách mới"><TitleForm/></Panel>}
    <Panel title="Danh mục đầu sách">
      {data.length ? <Table labels={["Nhan đề","Phân loại và kệ","Bản sao","Thao tác"]}>{data.slice(0,30).map(item=><tr key={item.id}>
        <td><strong>{item.title}</strong><small>{[item.author,item.publisher,item.publishYear].filter(Boolean).join(" · ")}</small>{item.isbn && <code>{item.isbn}</code>}</td>
        <td>{item.category??"—"}<small>{[item.classification,item.shelfLocation,item.language].filter(Boolean).join(" · ")}</small></td>
        <td><span className="badge good">{item.available} / {item.total} sẵn sàng</span></td>
        <td>{manage ? <><Link className="button small" href={`/?tab=copies&titleId=${encodeURIComponent(item.id)}`}>Bản sao</Link>
          <details className="panel-sub"><summary className="details-toggle">Sửa biên mục</summary><TitleForm item={item}/></details>
          {item.total === 0 && <details className="panel-sub"><summary className="details-toggle">Xóa đầu sách</summary>
            <Op op="deleteTitle" tab="catalog" className="stack"><Hidden name="id" value={item.id}/>
              <label className="inline-check"><input type="checkbox" name="confirm" required/> Xóa {item.title}</label>
              <button className="button danger small">Xác nhận xóa</button>
            </Op></details>}</>
          : <Op op="hold" tab="holds"><Hidden name="titleId" value={item.id}/><button className="button small">Đặt trước</button></Op>}</td>
      </tr>)}</Table> : <Empty message="Không tìm thấy đầu sách."/>}
      <Pager tab="catalog" q={q} page={page} next={data.length>30}/>
    </Panel>
  </>;
}
export async function Copies({ q,page,titleId }: { q:string; page:number; titleId:string }) {
  const [data,titles] = await Promise.all([
    rows<{ id:string; copyCode:string; title:string; status:string; condition:string|null; acquiredOn:Date|null; acquisitionSource:string|null; shelfLocation:string|null }>(`
      SELECT c.*,t.title,t."shelfLocation" FROM library."LibraryBookCopy" c JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId"
      WHERE ($3='' OR t.id=$3) AND ($1='' OR concat_ws(' ',c."copyCode",t.title,t."shelfLocation") ILIKE '%'||$1||'%')
      ORDER BY c."copyCode",c.id LIMIT 31 OFFSET $2`,[q,(page-1)*30,titleId]),
    rows<{ id:string; title:string }>(`SELECT id,title FROM library."LibraryBookTitle" WHERE id=$1 OR $1='' ORDER BY title LIMIT 200`,[titleId]),
  ]);
  return <><Panel title="Nhập bản sao vào kho">
    {titles.length ? <Op op="addCopies" tab="copies" className="form-grid">
      <Field label="Đầu sách"><select name="titleId" defaultValue={titleId} required><option value="">Chọn đầu sách</option>{titles.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></Field>
      <Field label="Chế độ phục vụ"><select name="status"><option value="AVAILABLE">Cho mượn</option><option value="REFERENCE">Chỉ đọc tại chỗ</option></select></Field>
      <label className="span2">Mã vạch hoặc số đăng ký cá biệt, mỗi dòng một mã<textarea name="barcodes" required placeholder="TV-000101"/></label>
      <Field label="Ngày nhập"><input type="date" name="acquiredOn"/></Field><Field label="Nguồn bổ sung"><input name="source" placeholder="Mua, biếu tặng…"/></Field>
      <Field label="Đơn giá (đồng)"><input name="cost" type="number" min="0"/></Field>
      <Field label="Tình trạng"><input name="condition" placeholder="Mới, tốt, cần tu sửa…"/></Field>
      <div><button className="button primary"><Barcode size={16}/> Nhập kho</button></div>
    </Op> : <Empty message="Tạo đầu sách trước khi nhập bản sao."/>}
  </Panel><Panel title="Danh sách bản sao" action={titleId && <Link href="/?tab=copies">Xem toàn bộ kho</Link>}>
    <SearchForm tab="copies" q={q} placeholder="Mã vạch, nhan đề hoặc vị trí kệ">{titleId && <Hidden name="titleId" value={titleId}/>}</SearchForm>
    {data.length ? <Table labels={["Mã vạch và nhan đề","Kệ và nguồn nhập","Trạng thái","Xử lý"]}>{data.slice(0,30).map(c=><tr key={c.id}>
      <td><code>{c.copyCode}</code><strong>{c.title}</strong></td><td>{c.shelfLocation??"—"}<small>{[c.acquisitionSource,c.acquiredOn ? dateShort(c.acquiredOn):null].filter(Boolean).join(" · ")}</small></td>
      <td><Badge code={c.status}/><small>{c.condition}</small></td><td>{c.status!=="BORROWED" && <Op op="copyState" tab="copies" className="inline-form"><Hidden name="id" value={c.id}/>
        <select name="status" defaultValue={c.status} aria-label="Trạng thái bản sao">{COPY_STATES.filter(s=>s!=="BORROWED").map(s=><option value={s} key={s}>{stateLabel[s]}</option>)}</select>
        <input name="condition" aria-label="Ghi chú tình trạng" placeholder="Tình trạng" defaultValue={c.condition??""}/><button className="button small">Lưu</button></Op>}</td>
    </tr>)}</Table> : <Empty/>}<Pager tab="copies" q={q} page={page} next={data.length>30} extra={titleId ? {titleId}:undefined}/>
  </Panel></>;
}
export function Circulation() {
  return <div className="grid2"><div id="checkout"><Panel title="Cho mượn sách">
    <Op op="checkout" tab="circulation" className="stack">
      <Field label="Mã thẻ hoặc mã học sinh"><input name="borrower" placeholder="Quét mã bạn đọc" required autoFocus/></Field>
      <Field label="Mã vạch bản sao, mỗi dòng một mã"><textarea name="barcodes" required rows={5} placeholder="Quét lần lượt từng bản sao"/></Field>
      <Field label="Hạn trả nếu chọn sớm hơn quy chế"><input name="dueOn" type="date"/></Field>
      <Field label="Ghi chú"><input name="note"/></Field>
      <div className="actions"><button className="button primary"><ArrowUpFromLine size={16}/> Lập phiếu mượn</button><Link className="button" href="/?tab=borrowers">Tra bạn đọc</Link></div>
    </Op>
  </Panel></div><div id="checkin"><Panel title="Nhận trả theo mã vạch">
    <Op op="checkin" tab="circulation" className="stack">
      <Field label="Mã vạch bản sao"><input name="barcode" placeholder="Quét mã bản sao" required/></Field>
      <Field label="Tình trạng khi nhận"><Disposition/></Field><Field label="Ghi chú nhận trả"><input name="note"/></Field>
      <div><button className="button primary"><ArrowDownToLine size={16}/> Xác nhận nhận trả</button></div>
    </Op>
  </Panel></div></div>;
}
type LoanRow = { id:string; loanCode:string | null; borrowedDate:Date; dueDate:Date; returnedDate:Date | null; renewalCount:number; status:string; name:string; code:string; className:string|null; overdue:boolean;
  items:{ id:string; barcode:string; title:string; status:string }[] };
export async function Loans({ viewer,q,page,state }: { viewer:Viewer; q:string; page:number; state:string }) {
  const manage=canManage(viewer);
  const data=await rows<LoanRow>(`SELECT l.*,b.name,b.code,b."className",(l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC') AS overdue,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'barcode',c."copyCode",'title',t.title,'status',i.status) ORDER BY i."createdAt",i.id)
      FROM library."LibraryLoanItem" i JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId" JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" WHERE i."loanId"=l.id),'[]') items
    FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId" WHERE ($3::bool OR b."studentId"=$4 OR b.id=$5)
      AND ($1='' OR concat_ws(' ',l."loanCode",b.code,b.name) ILIKE '%'||$1||'%')
      AND ($6='' OR ($6='open' AND l.status IN ${OPEN_LOANS}) OR ($6='overdue' AND l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC')
      OR ($6='closed' AND l.status NOT IN ${OPEN_LOANS})) ORDER BY l."borrowedDate" DESC,l.id LIMIT 31 OFFSET $2`, [q,(page-1)*30,manage,viewer.studentId,viewer.borrowerId,state]);
  return <Panel title={manage?"Phiếu mượn":"Phiếu mượn của tôi"} action={manage && <Link className="button primary" href="/?tab=circulation"><Plus size={16}/> Lập phiếu</Link>}>
    <SearchForm tab="loans" q={q} placeholder={manage?"Mã phiếu, mã thẻ hoặc tên bạn đọc":"Mã phiếu"}><Field label="Trạng thái"><select name="state" defaultValue={state}>
      <option value="">Tất cả</option><option value="open">Đang mượn</option><option value="overdue">Quá hạn</option><option value="closed">Đã đóng</option></select></Field></SearchForm>
    <div className="records panel-sub">{data.length ? data.slice(0,30).map(l=>{
      const open=l.items.some(i=>["BORROWED","OVERDUE"].includes(i.status));
      return <details className="record" key={l.id}><summary><code>{l.loanCode??"Phiếu cũ"}</code><strong>{l.name}</strong>{l.className&&<small>{l.className}</small>}
        <Badge code={l.overdue?"OVERDUE":l.status}/><small>Hạn {dateShort(l.dueDate)}</small></summary><div className="record-body">
        <p className="muted">Ngày mượn {dateShort(l.borrowedDate)} · Gia hạn {l.renewalCount} lần{l.returnedDate?` · Đóng ${dateShort(l.returnedDate)}`:""}</p>
        <Table labels={["Mã vạch","Tài liệu","Trạng thái","Thao tác"]}>{l.items.map(i=><tr key={i.id}><td><code>{i.barcode}</code></td><td>{i.title}</td><td><Badge code={i.status}/></td>
          <td>{manage&&["BORROWED","OVERDUE"].includes(i.status)&&<Op op="checkin" tab="loans" className="inline-form"><Hidden name="barcode" value={i.barcode}/><Disposition/><button className="button small">Xử lý</button></Op>}</td></tr>)}</Table>
        {open&&<div className="actions"><Op op="renew" tab="loans"><Hidden name="id" value={l.id}/><button className="button small">Gia hạn phiếu</button></Op>
          {manage&&<Op op="checkin" tab="loans"><Hidden name="loanId" value={l.id}/><Hidden name="disposition" value="AVAILABLE"/><button className="button small">Nhận trả toàn phiếu</button></Op>}</div>}
        </div></details>;
    }):<Empty/>}</div><Pager tab="loans" page={page} q={q} next={data.length>30} extra={{state}}/>
  </Panel>;
}
type ReaderRow = { id:string; studentId:string | null; name:string; code:string; className:string | null; kind:string; active:boolean; cardActive:boolean; expiresOn:Date|null };
function BorrowerForm({ b }: { b?: ReaderRow }) {
  return <Op op="saveBorrower" tab="borrowers" className="form-grid">
    {b && <Hidden name="id" value={b.id}/>}
    {!b?.studentId && <><Field label="Mã thẻ"><input name="cardCode" defaultValue={b?.code} required/></Field><Field label="Họ tên"><input name="fullName" defaultValue={b?.name} required/></Field>
      <Field label="Lớp / đơn vị"><input name="classLabel" defaultValue={b?.className??""}/></Field></>}
    <Field label="Nhóm bạn đọc"><select name="kind" defaultValue={b?.kind??"STUDENT"}>{Object.entries(kindLabel).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></Field>
    <Field label="Hạn thẻ"><input type="date" name="expiresOn" defaultValue={b?.expiresOn ? new Date(b.expiresOn).toISOString().slice(0,10):""}/></Field>
    <label className="inline-check"><input type="checkbox" name="active" defaultChecked={b?.cardActive??true}/> Thẻ hoạt động</label>
    <div><button className="button primary">{b?"Lưu thẻ":"Cấp thẻ"}</button></div>
  </Op>;
}
export async function Borrowers({ q,page }: { q:string; page:number }) {
  const [registered, directory] = await Promise.all([
    rows<ReaderRow>(`SELECT * FROM library."BorrowerView" WHERE $1='' OR concat_ws(' ',name,code,"className") ILIKE '%'||$1||'%' ORDER BY name,id LIMIT 31 OFFSET $2`,[q,(page-1)*30]),
    rows<{ id:string; code:string|null; fullName:string; className:string|null }>(`SELECT d.id,d.code,d."fullName",d."className" FROM library."DirectoryStudent" d
      WHERE d.active AND NOT EXISTS (SELECT FROM library."Borrower" b WHERE b."studentId"=d.id)
      AND ($1='' OR concat_ws(' ',d.code,d."fullName",d."className") ILIKE '%'||$1||'%') ORDER BY d."className",d."fullName" LIMIT 12`,[q]),
  ]);
  return <><Panel title="Tra cứu bạn đọc"><SearchForm tab="borrowers" q={q} placeholder="Mã thẻ, tên hoặc lớp"/></Panel><div className="grid2">
    <Panel title="Cấp thẻ thủ công"><BorrowerForm/></Panel>
    <Panel title="Cấp thẻ từ Danh bạ">{directory.length?<Table labels={["Mã và tên học sinh","Lớp","Thao tác"]}>{directory.map(s=><tr key={s.id}><td><code>{s.code}</code><strong>{s.fullName}</strong></td><td>{s.className??"—"}</td><td>
      <Op op="linkStudent" tab="borrowers"><Hidden name="studentId" value={s.id}/><button className="button small">Cấp thẻ</button></Op></td></tr>)}</Table>:<Empty message="Không có học sinh phù hợp để cấp thẻ từ Danh bạ."/>}</Panel>
  </div><Panel title="Thẻ đã cấp">{registered.length?<Table labels={["Bạn đọc","Nhóm và lớp","Hạn thẻ","Thao tác"]}>{registered.slice(0,30).map(b=><tr key={b.id}>
    <td><strong>{b.name}</strong><code>{b.code}</code></td><td>{kindLabel[b.kind]}<small>{b.className}</small></td><td>{dateShort(b.expiresOn)}<small>{b.active?"Hoạt động":"Tạm khóa"}</small></td><td><details><summary className="details-toggle">Cập nhật thẻ</summary><BorrowerForm b={b}/></details></td>
  </tr>)}</Table>:<Empty/>}<Pager tab="borrowers" q={q} page={page} next={registered.length>30}/></Panel></>;
}
export async function Holds({ viewer,q,page }: { viewer:Viewer; q:string; page:number }) {
  const manage=canManage(viewer);
  const [data,titles]=await Promise.all([
    rows<{ id:string; title:string; name:string; code:string; status:string; createdAt:Date; expiresAt:Date|null; position:number|null }>(`WITH positions AS (
      SELECT id, row_number() OVER(PARTITION BY "bookTitleId" ORDER BY "createdAt",id)::int AS position FROM library."Hold" WHERE status='WAITING' AND ("expiresAt" IS NULL OR "expiresAt">now())
      ) SELECT h.id,t.title,b.name,b.code,h."createdAt",h."expiresAt",p.position,
      CASE WHEN h.status='WAITING' AND h."expiresAt"<=now() THEN 'EXPIRED' ELSE h.status END AS status FROM library."Hold" h
      JOIN library."LibraryBookTitle" t ON t.id=h."bookTitleId" JOIN library."BorrowerView" b ON b.id=h."borrowerId" LEFT JOIN positions p ON p.id=h.id
      WHERE ($3::bool OR b."studentId"=$4 OR b.id=$5) AND ($1='' OR concat_ws(' ',t.title,b.name,b.code) ILIKE '%'||$1||'%')
      ORDER BY h."createdAt" DESC,h.id LIMIT 31 OFFSET $2`,[q,(page-1)*30,manage,viewer.studentId,viewer.borrowerId]),
    manage?rows<{id:string;title:string}>(`SELECT id,title FROM library."LibraryBookTitle" WHERE ($1='' OR concat_ws(' ',title,author,isbn) ILIKE '%'||$1||'%') ORDER BY title LIMIT 150`,[q]):Promise.resolve([]),
  ]);
  return <>{manage&&<Panel title="Đặt trước cho bạn đọc"><Op op="hold" tab="holds" className="form-grid">
    <Field label="Mã bạn đọc"><input name="borrower" required/></Field><Field label="Đầu sách"><select name="titleId" required><option value="">Chọn đầu sách</option>{titles.map(t=><option value={t.id} key={t.id}>{t.title}</option>)}</select></Field><div><button className="button primary">Đặt trước</button></div>
  </Op></Panel>}<Panel title={manage?"Hàng chờ đặt sách":"Sách tôi đặt trước"} action={!manage&&<Link href="/?tab=catalog">Tìm sách để đặt</Link>}>
    <SearchForm tab="holds" q={q} placeholder="Nhan đề hoặc mã bạn đọc"/>
    {data.length?<Table labels={["Đầu sách","Bạn đọc","Hàng chờ","Hạn giữ lượt","Thao tác"]}>{data.slice(0,30).map(h=><tr key={h.id}>
      <td>{h.title}</td><td>{h.name}<small>{h.code}</small></td><td><Badge code={h.status}/>{h.position&&<small>Vị trí {h.position}</small>}</td><td>{dateShort(h.expiresAt)}</td><td>{h.status==="WAITING"&&<Op op="cancelHold" tab="holds"><Hidden name="id" value={h.id}/><button className="button danger small">Hủy đặt</button></Op>}</td>
    </tr>)}</Table>:<Empty/>}<Pager tab="holds" q={q} page={page} next={data.length>30}/></Panel></>;
}
export async function Inventory({ selected }: { selected:string }) {
  const lists=await rows<{ id:string;label:string;createdAt:Date;closedAt:Date|null;expected:number;seen:number }>(`SELECT inv.*,count(i."copyId")::int AS expected,
    count(i."seenAt")::int AS seen FROM library."Inventory" inv LEFT JOIN library."InventoryItem" i ON i."inventoryId"=inv.id GROUP BY inv.id ORDER BY inv."createdAt" DESC LIMIT 25`);
  const open=lists.find(i=>!i.closedAt), focus=lists.find(i=>i.id===selected)??open??lists[0];
  const missing=focus?await rows<{ barcode:string;title:string;status:string }>(`SELECT c."copyCode" barcode,t.title,i."expectedStatus" status FROM library."InventoryItem" i
    JOIN library."LibraryBookCopy" c ON c.id=i."copyId" JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" WHERE i."inventoryId"=$1 AND i."seenAt" IS NULL ORDER BY c."copyCode" LIMIT 100`,[focus.id]):[];
  return <><Panel title="Kiểm kê kho sách">
    {open?<><p><strong>{open.label}</strong> · Đã kiểm {open.seen} / {open.expected} bản sao</p><div className="actions panel-sub">
      <Op op="scanInventory" tab="inventory" className="inline-form"><Hidden name="id" value={open.id}/><input name="barcode" aria-label="Mã vạch" placeholder="Quét mã vạch" required autoFocus/><button className="button primary"><ScanBarcode size={16}/> Ghi nhận</button></Op>
      <Op op="closeInventory" tab="inventory"><Hidden name="id" value={open.id}/><button className="button">Kết thúc kiểm kê</button></Op>
    </div></>:<Op op="startInventory" tab="inventory" className="inline-form"><input name="label" aria-label="Tên đợt kiểm kê" placeholder="Tên đợt kiểm kê" required/><button className="button primary">Mở đợt kiểm kê</button></Op>}
  </Panel>{focus&&<Panel title={`Chưa quét · ${focus.label}`} action={<Link className="button small" href={`/api/export?kind=inventory&id=${focus.id}`}><FileDown size={16}/> CSV đối chiếu</Link>}>
    {missing.length?<Table labels={["Mã vạch","Đầu sách","Tình trạng khi mở đợt"]}>{missing.map(m=><tr key={m.barcode}><td><code>{m.barcode}</code></td><td>{m.title}</td><td><Badge code={m.status}/></td></tr>)}</Table>:<Empty message="Đã ghi nhận toàn bộ danh sách đối chiếu."/>}
    {focus.expected-focus.seen>100&&<p className="muted">Hiển thị 100 bản sao đầu. Tải CSV để xem đầy đủ.</p>}
  </Panel>}<Panel title="Lịch sử kiểm kê">{lists.length?<Table labels={["Đợt kiểm kê","Ngày mở","Đã ghi nhận","Trạng thái"]}>{lists.map(inv=><tr key={inv.id}><td><Link href={`/?tab=inventory&id=${inv.id}`}>{inv.label}</Link></td><td>{dateShort(inv.createdAt)}</td><td>{inv.seen} / {inv.expected}</td><td>{inv.closedAt?`Đóng ${dateShort(inv.closedAt)}`:"Đang mở"}</td></tr>)}</Table>:<Empty/>}</Panel></>;
}
export async function Settings({ admin }: { admin:boolean }) {
  const [policies, localAccounts] = await Promise.all([
    rows<{kind:string;maxBooks:number;loanDays:number;renewalDays:number;maxRenewals:number;holdDays:number;blockOverdue:boolean}>(`SELECT * FROM library."Policy" ORDER BY kind DESC`),
    admin ? allowsLocalAccounts() : false,
  ]);
  return <><div className="grid2">{policies.map(p=><Panel title={kindLabel[p.kind]} key={p.kind}>
    {admin?<Op op="savePolicy" tab="settings" className="form-grid"><Hidden name="kind" value={p.kind}/>
      {([["maxBooks","Hạn mức bản sao",1,100],["loanDays","Số ngày cho mượn",1,365],["renewalDays","Số ngày gia hạn",1,365],["maxRenewals","Lượt gia hạn tối đa",0,20],["holdDays","Số ngày giữ lượt đặt",1,90]] as const).map(([key,label,min,max])=>
        <Field label={label} key={key}><input name={key} type="number" min={min} max={max} defaultValue={p[key]} required/></Field>)}
      <label className="inline-check"><input type="checkbox" name="blockOverdue" defaultChecked={p.blockOverdue}/> Chặn mượn khi có sách quá hạn</label><div><button className="button primary">Lưu quy chế</button></div>
    </Op>:<p>Tối đa {p.maxBooks} bản · {p.loanDays} ngày · Gia hạn {p.maxRenewals} lượt</p>}
  </Panel>)}</div>{localAccounts&&<Panel title="Tạo tài khoản Thư viện">
    <Op op="createAccount" tab="settings" className="form-grid"><Field label="Tên đăng nhập"><input name="username" autoComplete="off" required/></Field><Field label="Họ tên"><input name="fullName" required/></Field>
      <Field label="Vai trò"><select name="role"><option value="LIBRARIAN">Thủ thư</option><option value="READER">Bạn đọc</option></select></Field><Field label="Mã thẻ nếu là bạn đọc"><input name="borrower"/></Field>
      <Field label="Mật khẩu từ 12 ký tự"><input name="password" type="password" minLength={12} maxLength={72} autoComplete="new-password" required/></Field><div><button className="button primary"><Users size={16}/> Tạo tài khoản</button></div></Op>
  </Panel>}</>;
}
export async function Reports() {
  const [late,stats,popular]=await Promise.all([
    rows<{ code:string;name:string;className:string|null;due:Date;days:number;books:number }>(`SELECT coalesce(l."loanCode",l.id) code,b.name,b."className",l."dueDate" due,
      greatest(1,((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-((l."dueDate" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)) days,
      count(i.id)::int books FROM library."LibraryLoan" l JOIN library."BorrowerView" b ON b.id=l."borrowerId"
      JOIN library."LibraryLoanItem" i ON i."loanId"=l.id AND i.status IN ('BORROWED','OVERDUE')
      WHERE l.status IN ${OPEN_LOANS} AND l."dueDate"<now() AT TIME ZONE 'UTC' GROUP BY l.id,b.name,b."className" ORDER BY l."dueDate" LIMIT 100`),
    rows<{ status:string;count:number }>(`SELECT status,count(*)::int AS count FROM library."LibraryBookCopy" GROUP BY status ORDER BY count DESC`),
    rows<{ title:string;count:number }>(`SELECT t.title,count(*)::int AS count FROM library."LibraryLoanItem" i JOIN library."LibraryBookCopy" c ON c.id=i."bookCopyId"
      JOIN library."LibraryBookTitle" t ON t.id=c."bookTitleId" WHERE i."createdAt">=now()-interval '90 days' GROUP BY t.id ORDER BY count DESC,t.title LIMIT 8`),
  ]);
  return <><Panel title="Danh sách sách quá hạn" action={<div className="toolbar"><Link className="button small" href="/api/export?kind=overdue"><FileDown size={16}/> CSV quá hạn</Link><Link className="button small" href="/api/export?kind=loans">Sổ mượn trả</Link></div>}>
    {late.length?<Table labels={["Phiếu","Bạn đọc","Lớp / đơn vị","Hạn trả","Số ngày quá hạn","Chưa trả"]}>{late.map(r=><tr key={r.code}><td><code>{r.code}</code></td><td>{r.name}</td><td>{r.className??"—"}</td><td>{dateShort(r.due)}</td><td>{r.days}</td><td>{r.books}</td></tr>)}</Table>:<Empty message="Hiện không có sách quá hạn."/>}
  </Panel><div className="grid2"><Panel title="Tình trạng kho" action={<Link href="/api/export?kind=copies">CSV bản sao</Link>}><ul className="list">{stats.map(s=><li key={s.status}><Badge code={s.status}/><strong>{fmtNumber(s.count)}</strong></li>)}</ul></Panel>
    <Panel title="Sách được mượn nhiều trong 90 ngày">{popular.length?<Table labels={["Nhan đề","Lượt mượn"]}>{popular.map((s,i)=><tr key={`${s.title}-${i}`}><td>{s.title}</td><td>{s.count}</td></tr>)}</Table>:<Empty/>}</Panel></div></>;
}
