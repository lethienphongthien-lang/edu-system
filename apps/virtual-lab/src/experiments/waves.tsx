import { useRef, useState } from "react";
import { ExperimentShell } from "../components/ExperimentShell";
import { Icon } from "../components/Icons";
import { Slider } from "../components/Slider";
import { contentOf } from "../content";
import { b, useLang } from "../lib/lang";
import "../styles-physics.css";
import { stringWaveSpeed, wavelength } from "./models-physics";
import { useRaf } from "./use-raf";

const C = contentOf("song-co");
const MU = 0.5; // kg/m
const LEN = 10; // m chiều dài sợi dây
const MARK = 8; // m vị trí vạch đo
const W = 520, H = 260, X0 = 20, PX = 48, AXIS = 130, AMP = 55;

export function Waves() {
  const { t } = useLang();
  const [f, setF] = useState(1);
  const [tension, setTension] = useState(8);
  const [running, setRunning] = useState(true);
  const [target] = useState(() => [3, 4, 5][Math.floor(Math.random() * 3)]);
  const v = stringWaveSpeed(tension, MU);
  const lam = wavelength(v, f);
  const sim = useRef({ t: 0, done: false });
  const [time, setTime] = useState(0);
  const [measured, setMeasured] = useState<number | null>(null);

  const restart = () => {
    sim.current = { t: 0, done: false };
    setTime(0);
    setMeasured(null);
  };
  const [key, setKey] = useState("");
  const k = `${f}|${tension}`;
  if (k !== key) {
    setKey(k);
    restart();
  }

  useRaf((dt) => {
    const s = sim.current;
    s.t += dt;
    const t0 = 1 / (4 * f);
    const xc = v * (s.t - t0);
    if (!s.done && xc >= MARK) {
      s.done = true;
      const tc = s.t - (xc - MARK) / v;
      setMeasured(MARK / (tc - t0));
    }
    setTime(s.t);
  }, running);

  const t0 = 1 / (4 * f);
  const xc = v * (time - t0);
  const omega = 2 * Math.PI * f;
  const kk = (2 * Math.PI) / lam;
  const yAt = (x: number) => (x <= v * time ? AMP * Math.sin(omega * time - kk * x) : 0);
  const pts: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const x = (i / 200) * LEN;
    pts.push(`${X0 + x * PX},${AXIS - yAt(x)}`);
  }
  const crestOn = xc >= 0 && xc <= LEN;
  const elapsed = Math.max(0, time - t0);

  return (
    <ExperimentShell
      content={C}
      columns={[
        { key: "f", label: t("Tần số f (Hz)", "Frequency f (Hz)"), digits: 2 },
        { key: "tension", label: t("Lực căng F (N)", "Tension F (N)"), digits: 1 },
        { key: "lam", label: t("Bước sóng λ (m)", "Wavelength λ (m)"), digits: 2 },
        { key: "v", label: t("Vận tốc đo v (m/s)", "Measured speed v (m/s)"), digits: 2 },
      ]}
      snapshot={() => (measured === null ? null : { f, tension, lam, v: measured })}
      needed={5}
      challenge={{
        text: b(`Chọn tần số và lực căng để sóng truyền với vận tốc v ≈ ${target} m/s (sai số 0,2). Đợi đỉnh sóng chạm vạch đo.`, `Choose frequency and tension for a wave speed of v ≈ ${target} m/s (±0.2). Wait for the crest to reach the marker.`),
        done: measured !== null && Math.abs(measured - target) <= 0.2,
      }}
      stage={
        <>
          <div className="viewport">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("Sóng truyền trên dây", "Wave travelling on a string")}>
              <rect width={W} height={H} className="v-bg" />
              <line x1={X0} x2={X0 + LEN * PX} y1={AXIS} y2={AXIS} className="ph-muted" strokeDasharray="4 5" />
              <line x1={X0 + MARK * PX} x2={X0 + MARK * PX} y1={AXIS - 80} y2={AXIS + 80} className="ph-muted" />
              <text x={X0 + MARK * PX} y={AXIS - 86} textAnchor="middle" className="ph-sub">{t("vạch đo", "marker")} {MARK} m</text>
              <polyline points={pts.join(" ")} className="ph-ray" />
              <rect x={X0 - 12} y={AXIS - 22} width={12} height={44} rx={3} className="ph-solid" />
              {crestOn && <circle cx={X0 + xc * PX} cy={AXIS - AMP} r={7} fill="var(--accent-2)" stroke="#fff" strokeWidth={2} />}
              {/* thước λ */}
              {lam * PX < LEN * PX && (
                <g>
                  <line x1={X0} x2={X0 + Math.min(lam, LEN) * PX} y1={H - 30} y2={H - 30} className="ph-line" />
                  <text x={X0} y={H - 12} className="ph-sub">λ = {lam.toFixed(2)} m</text>
                </g>
              )}
              {[0, 2, 4, 6, 8, 10].map((m) => (
                <text key={m} x={X0 + m * PX} y={H - 50} textAnchor="middle" className="ph-sub">{m}</text>
              ))}
            </svg>
          </div>
          <div className="stats">
            <div><span>{t("Thời gian đo", "Timer")}</span><b>{measured === null ? elapsed.toFixed(2) : (MARK / measured).toFixed(2)} s</b></div>
            <div><span>{t("Bước sóng λ", "Wavelength λ")}</span><b>{lam.toFixed(2)} m</b></div>
            <div><span>{t("Vận tốc đo (đỉnh sóng)", "Measured speed (crest)")}</span><b>{measured === null ? t("đang đo…", "measuring…") : `${measured.toFixed(2)} m/s`}</b></div>
          </div>
        </>
      }
      controls={
        <>
          <Slider label={t("Tần số f", "Frequency f")} unit="Hz" value={f} min={0.5} max={3} step={0.25} digits={2} onChange={setF} />
          <Slider label={t("Lực căng dây F", "String tension F")} unit="N" value={tension} min={2} max={18} step={1} onChange={setTension} />
          <p className="ph-note">{t(`Khối lượng trên mỗi mét dây μ = ${MU} kg/m. Đồng hồ chạy từ khi đỉnh sóng đầu tiên rời tay đến vạch đo ${MARK} m.`, `Mass per metre μ = ${MU} kg/m. The timer runs from when the first crest leaves the hand until it reaches the ${MARK} m marker.`)}</p>
          <button className="btn ghost" onClick={() => setRunning((r) => !r)}>
            <Icon name={running ? "pause" : "play"} size={15} /> {running ? t("Tạm dừng", "Pause") : t("Tiếp tục", "Resume")}
          </button>
          <button className="btn ghost" onClick={restart}>{t("Phát lại sóng", "Replay wave")}</button>
        </>
      }
    />
  );
}
