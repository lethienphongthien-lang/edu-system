import Link from "next/link";
import { ArrowLeftRight, BookMarked, BookOpen, CalendarClock, ClipboardCheck, ClipboardList, ExternalLink, FileBarChart, Layers, LayoutDashboard, LogOut, Settings2, Users } from "lucide-react";
import { canManage, requireViewer } from "@/lib/auth";
import { logoutAction } from "./actions";
import { Borrowers, Catalog, Circulation, Copies, Holds, Inventory, Loans, Overview, Reports, Settings } from "./sections";

const nav = [
  ["overview","Tổng quan",LayoutDashboard], ["circulation","Mượn / trả sách",ArrowLeftRight], ["catalog","Đầu sách",BookOpen],
  ["copies","Bản sao",Layers], ["loans","Phiếu mượn",ClipboardList], ["borrowers","Bạn đọc",Users], ["holds","Đặt trước",BookMarked],
  ["inventory","Kiểm kê",ClipboardCheck], ["reports","Báo cáo",FileBarChart], ["settings","Quy chế",Settings2],
] as const;
const descriptions: Record<string,string> = {
  overview:"Theo dõi tình trạng kho và các phiếu mượn đang mở.", circulation:"Lập phiếu theo mã thẻ, nhận trả từng bản sao hoặc cả phiếu.",
  catalog:"Tra cứu nhan đề, tác giả, ISBN và vị trí sách.", copies:"Quản lý mã vạch, nguồn bổ sung và tình trạng từng bản sao.",
  loans:"Tra cứu lịch sử mượn trả, hạn trả và lượt gia hạn.", borrowers:"Cấp thẻ, quản lý hạn sử dụng và tìm học sinh trong Danh bạ.",
  holds:"Xử lý lượt đặt theo thứ tự và theo dõi thời hạn.", inventory:"Đối chiếu bản sao trên kệ với danh sách có trong kho.",
  reports:"Theo dõi quá hạn và xuất dữ liệu phục vụ nghiệp vụ.", settings:"Hạn mức, thời hạn cho mượn và gia hạn theo nhóm bạn đọc.",
};
function appLinks() {
  return [["EduConnect",process.env.EDUCONNECT_URL],["Cổng Đoàn",process.env.DOAN_URL],["Dashboard",process.env.DASHBOARD_URL]].flatMap(([label,value])=>{
    if (!value) return [];
    try { const url=new URL(value); return /^https?:$/.test(url.protocol) ? [[label,url.href] as const] : []; } catch {return [];}
  });
}

type Params = { tab?:string; q?:string; id?:string; add?:string; titleId?:string; state?:string; page?:string; ok?:string; error?:string };
export const dynamic = "force-dynamic";
export default async function Library({searchParams}: {searchParams:Promise<Params>}) {
  const sp = await searchParams;
  const next = new URLSearchParams();
  for (const key of ["tab", "q", "titleId", "state", "page", "id"] as const) {
    if (typeof sp[key] === "string" && sp[key]) next.set(key, sp[key].slice(0, 100));
  }
  const viewer = await requireViewer(next.size ? `/?${next}` : "/");
  const manage=canManage(viewer);
  const allowed=manage?nav:nav.filter(([id])=>["catalog","loans","holds"].includes(id));
  const [tab,title,Icon]=allowed.find(([id])=>id===(sp.tab==="my-loans"?"loans":sp.tab))??allowed[0];
  const q=String(sp.q??"").trim().slice(0,100), pageStr=Number(sp.page), page=Number.isInteger(pageStr)?Math.min(Math.max(pageStr,1),10000):1;
  const state=["open","overdue","closed"].includes(sp.state??"")?sp.state??"":"";
  return <div className="shell"><aside className="sidebar">
    <Link className="brand" href="/"><span className="brand-mark"><BookOpen size={23}/></span><span><strong>Thư viện</strong><small>Edu System</small></span></Link>
    <nav className="side-nav" aria-label="Nghiệp vụ thư viện">{allowed.map(([k,label,LinkIcon])=>
      <Link aria-current={k===tab?"page":undefined} key={k} href={`/?tab=${k}`}><LinkIcon size={18}/><span>{k==="loans"&&!manage?"Phiếu mượn của tôi":label}</span></Link>)}</nav>
    {appLinks().length>0&&<div className="side-bottom">{appLinks().map(([name,url])=><a key={name} href={url}><ExternalLink size={14}/>{name}</a>)}</div>}
  </aside><div className="main"><header className="topbar"><div className="topbar-context"><Icon size={18}/>{title}</div>
    <div className="user"><span className="avatar">{viewer.name.trim().slice(0,1).toUpperCase()}</span><div className="user-info"><strong>{viewer.name}</strong>
      <small>{viewer.role==="ADMIN"?"Quản trị Thư viện":viewer.role==="LIBRARIAN"?"Thủ thư":"Bạn đọc"}</small></div>
      <form action={logoutAction}><button className="button icon" title="Đăng xuất" aria-label="Đăng xuất"><LogOut size={17}/></button></form>
    </div></header><main className="body"><div className="heading"><div><h1>{tab==="loans"&&!manage?"Phiếu mượn của tôi":title}</h1><p>{descriptions[tab]}</p></div>
      {tab==="overview"&&<small className="toolbar"><CalendarClock size={16}/>{new Intl.DateTimeFormat("vi-VN",{dateStyle:"long",timeZone:"Asia/Ho_Chi_Minh"}).format(new Date())}</small>}
    </div>
    {sp.ok&&<div role="status" className="notice">{String(sp.ok).slice(0,180)}</div>}{sp.error&&<div role="alert" className="notice error">{String(sp.error).slice(0,180)}</div>}
    {tab==="overview"&&<Overview/>}{tab==="circulation"&&<Circulation/>}{tab==="catalog"&&<Catalog q={q} page={page} manage={manage} add={sp.add==="1"}/>}
    {tab==="copies"&&<Copies q={q} page={page} titleId={String(sp.titleId??"").slice(0,100)}/>}{tab==="loans"&&<Loans viewer={viewer} q={q} page={page} state={state}/>}
    {tab==="borrowers"&&<Borrowers q={q} page={page}/>}{tab==="holds"&&<Holds viewer={viewer} q={q} page={page}/>}{tab==="inventory"&&<Inventory selected={String(sp.id??"").slice(0,100)}/>}
    {tab==="reports"&&<Reports/>}{tab==="settings"&&<Settings admin={viewer.role==="ADMIN"}/>}
  </main></div></div>;
}
