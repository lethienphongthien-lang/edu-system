import { Topbar, type Crumb } from "./topbar";

export function Page({ title, sub, back, children, current = title }: { title: string; sub?: string; back?: [string, string]; children: React.ReactNode; current?: string }) {
  const crumbs: Crumb[] = back ? [back, [current]] : [["Trang chủ", "/"], [current]];
  return (
    <main className="vx-wrap">
      <Topbar crumbs={crumbs} />
      <header className="ui-head">
        <h1 className="vx-h1">{title}</h1>
        {sub && <p className="vx-sub">{sub}</p>}
      </header>
      {children}
    </main>
  );
}
