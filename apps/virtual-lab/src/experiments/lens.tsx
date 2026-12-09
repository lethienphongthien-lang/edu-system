import { useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { lensImage } from "./models-physics";

const C = contentOf("thau-kinh");
const W = 520, H = 300, XL = 260, AX = 150, S = 6, HO = 40;
const D_MIN = 4, D_MAX = 40;

export function Lens() {
  const { t } = useLang();
  const [f, setF] = useState(10);
  const [d, setD] = useState(25);
  const [target] = useState(() => [2, 3][Math.floor(Math.random() * 2)]);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const img = lensImage(f, d);

  const xo = XL - d * S, yo = AX - HO;
  const dir1 = { x: f * S, y: AX - yo }; // tia song song -> qua tiêu điểm ảnh
  const dir2 = { x: XL - xo, y: AX - yo }; // tia qua quang tâm
  const far = 400;
  const ray = (from: { x: number; y: number }, dir: { x: number; y: number }, len: number) => {
    const l = Math.hypot(dir.x, dir.y) || 1;
    return { x: from.x + (dir.x / l) * len, y: from.y + (dir.y / l) * len };
  };
  const e1 = ray({ x: XL, y: yo }, dir1, far);
  const e2 = ray({ x: XL, y: AX }, dir2, far);
  const xi = img ? XL + img.dp * S : 0;
  const hi = img ? img.m * HO : 0; // < 0 nếu ngược
  const yi = AX - hi;
  const showImg = img !== null && xi > -60 && xi < W + 60;

  const setFromPointer = (clientX: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * W;
    const nd = Math.round(((XL - x) / S) * 2) / 2;
    setD(Math.min(D_MAX, Math.max(D_MIN, nd)));
  };

  const arrow = (x: number, y1: number, y2: number, color: string, dashed = false) => (
    <g stroke={color} strokeWidth={4} strokeDasharray={dashed ? "6 5" : undefined} fill="none" strokeLinecap="round">
      <line x1={x} y1={y1} x2={x} y2={y2} />
      <polyline points={`${x - 6},${y2 + (y2 < y1 ? 10 : -10)} ${x},${y2} ${x + 6},${y2 + (y2 < y1 ? 10 : -10)}`} />
    </g>
  );

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "f", label: t("Tiêu cự f (cm)", "Focal length f (cm)"), digits: 1 },
        { key: "d", label: t("Khoảng cách vật d (cm)", "Object distance d (cm)"), digits: 1 },
        { key: "dp", label: t("Khoảng cách ảnh d′ (cm)", "Image distance d′ (cm)"), digits: 2 },
        { key: "m", label: t("Độ phóng đại m", "Magnification m"), digits: 2 },
        { key: "invd", label: "1/d (1/cm)", digits: 3 },
        { key: "invdp", label: "1/d′ (1/cm)", digits: 3 },
      ]}
      snapshot={() => (img === null ? null : { f, d, dp: img.dp, m: img.m, invd: 1 / d, invdp: 1 / img.dp })}
      needed={5}
      challenge={{
        text: b(`Đặt vật để thu được ảnh thật, ngược chiều, lớn gấp ${target} lần vật (|m| ≈ ${target}, sai số 0,1).`, `Place the object to get a real, inverted image ${target} times as large (|m| ≈ ${target}, ±0.1).`),
        done: img !== null && img.real && Math.abs(Math.abs(img.m) - target) <= 0.1,
      }}
      stage={
        <>
          <div className="viewport" style={{ touchAction: "pan-y" }}>
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={t("Thấu kính hội tụ", "Converging lens")}
              onPointerDown={(e) => { drag.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); setFromPointer(e.clientX); }}
              onPointerMove={(e) => drag.current && setFromPointer(e.clientX)}
              onPointerUp={() => (drag.current = false)}
              onPointerCancel={() => (drag.current = false)}
              style={{ cursor: "ew-resize" }}
            >
              <rect width={W} height={H} className="v-bg" />
              <line x1={0} x2={W} y1={AX} y2={AX} className="ph-muted" />
              <ellipse cx={XL} cy={AX} rx={9} ry={105} fill="var(--accent)" opacity={0.25} stroke="var(--accent)" strokeWidth={2} />
              {[-1, 1].map((s) => (
                <g key={s}>
                  <circle cx={XL + s * f * S} cy={AX} r={4} fill="var(--text)" />
                  <text x={XL + s * f * S} y={AX + 20} textAnchor="middle" className="ph-sub">{s < 0 ? "F" : "F′"}</text>
                </g>
              ))}
              {/* tia sáng */}
              <polyline points={`${xo},${yo} ${XL},${yo} ${e1.x},${e1.y}`} className="ph-ray" opacity={0.9} />
              <polyline points={`${xo},${yo} ${XL},${AX} ${e2.x},${e2.y}`} className="ph-ray ph-ray-alt" />
              {img && !img.real && showImg && (
                <>
                  <line x1={XL} y1={yo} x2={xi} y2={yi} className="ph-ray-dot" />
                  <line x1={XL} y1={AX} x2={xi} y2={yi} className="ph-ray-dot" />
                </>
              )}
              {arrow(xo, AX, yo, "var(--text)")}
              <text x={xo} y={H - 14} textAnchor="middle" className="ph-label">{t("vật", "object")}</text>
              {showImg && arrow(xi, AX, Math.max(8, Math.min(H - 8, yi)), "var(--accent-2)", img!.dp < 0)}
              {showImg && <text x={Math.max(30, Math.min(W - 30, xi))} y={H - 14} textAnchor="middle" className="ph-label" style={{ fill: "var(--accent-2)" }}>{img!.real ? t("ảnh thật", "real image") : t("ảnh ảo", "virtual image")}</text>}
              {img === null && <text x={W - 14} y={24} textAnchor="end" className="ph-label">{t("d = f: ảnh ở vô cực", "d = f: image at infinity")}</text>}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Ảnh", "Image")}</span><b>{img === null ? "∞" : img.real ? t("thật, ngược", "real, inverted") : t("ảo, cùng chiều", "virtual, upright")}</b></div>
            <div><span>d′</span><b>{img === null ? "∞" : `${img.dp.toFixed(1)} cm`}</b></div>
            <div><span>{t("Độ phóng đại m", "Magnification m")}</span><b>{img === null ? "∞" : img.m.toFixed(2)}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Khoảng cách vật d (hoặc kéo vật)", "Object distance d (or drag it)")} unit="cm" value={d} min={D_MIN} max={D_MAX} step={0.5} digits={1} onChange={setD} />
          <Slider label={t("Tiêu cự f", "Focal length f")} unit="cm" value={f} min={5} max={15} step={1} onChange={setF} />
          <p className="ph-note">{t("Kéo ngang trên hình để dời vật. Chấm F, F′ là các tiêu điểm.", "Drag horizontally on the picture to move the object. F and F′ are the focal points.")}</p>
        </>
      }
    />
  );
}
