import { Topbar, type Crumb } from "./topbar";

export function Page({ title, sub, back, children, current = title, slot }: { title: string; sub?: string; back?: [string, string]; children: React.ReactNode; current?: string; slot?: boolean }) {
  const crumbs: Crumb[] = back ? [back, [current]] : [["Trang chủ", "/"], [current]];
  return (
    <main className="vx-wrap">
      <Topbar crumbs={crumbs} />
      <header className={slot ? "ui-head ui-head-slot" : "ui-head"}>
        <div><h1 className="vx-h1">{title}</h1>{sub && <p className="vx-sub">{sub}</p>}</div>
        {slot && <div id="head-slot" className="head-slot" />}
      </header>
      {children}
    </main>
  );
}
