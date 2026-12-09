import type { Subject } from "../types";

const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function SubjectIcon({ subject, size = 22 }: { subject: Subject; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...p} aria-hidden>
      {subject === "ly" && (
        <>
          <circle cx="12" cy="12" r="1.6" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
        </>
      )}
      {subject === "hoa" && (
        <>
          <path d="M9 3h6M10 3v6L4.8 18.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9V3" />
          <path d="M7.5 15h9" />
        </>
      )}
      {subject === "sinh" && (
        <>
          <path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15" />
          <path d="M5 19c3-5 6-8 10-10" />
        </>
      )}
    </svg>
  );
}

export function Icon({ name, size = 18 }: { name: "home" | "clock" | "logout" | "chevron" | "formula" | "book" | "chart" | "speaker" | "sun" | "moon" | "check" | "menu" | "download" | "trash" | "play" | "pause" | "reset" | "plus" | "target" | "arrow"; size?: number }) {
  const d: Record<string, React.ReactNode> = {
    home: <path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    logout: <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />,
    chevron: <path d="M6 9l6 6 6-6" />,
    formula: <path d="M6 5h12l-7 7 7 7H6" />,
    book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6" />,
    chart: <path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3" />,
    speaker: <path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a8 8 0 0 1 0 12" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
      </>
    ),
    moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    download: <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />,
    trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
    play: <path d="M7 4.5v15l12-7.5z" />,
    pause: <path d="M8 5v14M16 5v14" />,
    reset: <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />,
    plus: <path d="M12 5v14M5 12h14" />,
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...p} aria-hidden>
      {d[name]}
    </svg>
  );
}
