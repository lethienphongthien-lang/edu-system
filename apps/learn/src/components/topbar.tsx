import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";

export type Crumb = [label: string, href?: string];

export function Topbar({ crumbs }: { crumbs: Crumb[] }) {
  const parent = crumbs.slice(0, -1).findLast(([, href]) => href);
  return (
    <div className="learn-topbar">
      {parent?.[1] && (
        <Link className="learn-back" href={parent[1]} aria-label={`Quay về ${parent[0]}`} title={`Quay về ${parent[0]}`}>
          <ArrowLeft size={19} aria-hidden />
        </Link>
      )}
      <nav className="learn-crumbs" aria-label="Đường dẫn">
        <ol>
          {crumbs.map(([label, href], i) => (
            <li key={i}>
              {i > 0 && <ChevronRight size={14} aria-hidden />}
              {href && i < crumbs.length - 1
                ? <Link href={href}>{label}</Link>
                : <span aria-current={i === crumbs.length - 1 ? "page" : undefined}>{label}</span>}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
