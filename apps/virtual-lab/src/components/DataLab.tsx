import { useMemo, useState } from "react";
import { evalFit, linearFit, powerFit } from "../lib/fit";
import { describeRelation } from "../lib/describe";
import { useLang } from "../lib/lang";
import { useMode } from "../lib/mode";
import { Icon } from "./Icons";
import { LineChart } from "./LineChart";

export interface Column {
  key: string;
  label: string;
  digits?: number;
  /** Đại lượng kết quả quan trọng nhất, dùng làm trục dọc mặc định. */
  primary?: boolean;
}
export type Rec = Record<string, number>;

interface Props {
  columns: Column[];
  records: Rec[];
  onClear: () => void;
  onRemove: (i: number) => void;
  filename: string;
}

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? +v.toPrecision(d) : "–");

export function DataLab({ columns, records, onClear, onRemove, filename }: Props) {
  const { t, p } = useLang();
  const mode = useMode();
  const [xk, setXk] = useState(columns[0].key);
  const [yk, setYk] = useState((columns.find((c) => c.primary) ?? columns[columns.length - 1]).key);
  const xs = records.map((r) => r[xk]);
  const ys = records.map((r) => r[yk]);
  const xc = columns.find((c) => c.key === xk) ?? columns[0];
  const yc = columns.find((c) => c.key === yk) ?? columns[columns.length - 1];

  const { lin, pow, best } = useMemo(() => {
    const lin = records.length >= 3 ? linearFit(xs, ys) : null;
    const pow = records.length >= 3 ? powerFit(xs, ys) : null;
    const best = lin && pow ? (pow.r2 > lin.r2 + 0.005 ? pow : lin) : (lin ?? pow);
    return { lin, pow, best };
  }, [records, xk, yk]); // eslint-disable-line react-hooks/exhaustive-deps

  const xmax = Math.max(1e-9, ...xs) * 1.08;
  const curve: [number, number][] | null = best ? Array.from({ length: 60 }, (_, i) => [(xmax * (i + 1)) / 60, evalFit(best, (xmax * (i + 1)) / 60)] as [number, number]) : null;

  const csv = () => {
    const text = [columns.map((c) => c.label).join(","), ...records.map((r) => columns.map((c) => r[c.key]).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv" }));
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (records.length === 0)
    return (
      <div className="empty">
        <Icon name="plus" size={28} />
        <p>{t("Chưa có số liệu. Chỉnh thông số rồi bấm “Ghi lại” để thêm một lần đo.", "No data yet. Adjust the settings and press “Record” to add a measurement.")}</p>
      </div>
    );

  const sel = (value: string, set: (v: string) => void, label: string) => (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {columns.map((c) => (
          <option key={c.key} value={c.key}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="datalab">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              {columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                {columns.map((c) => (
                  <td key={c.key}>{r[c.key].toFixed(c.digits ?? 2)}</td>
                ))}
                <td>
                  <button className="icon-btn" aria-label={t("Xóa lần đo", "Delete measurement")} onClick={() => onRemove(i)}>
                    <Icon name="trash" size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="row-actions">
          {mode === "advanced" && <button className="btn ghost sm" onClick={csv}>
            <Icon name="download" size={15} /> {t("Xuất CSV", "Export CSV")}
          </button>}
          <button className="btn ghost sm" onClick={onClear}>
            {t("Xóa tất cả", "Clear all")}
          </button>
        </div>
      </div>

      <div className="analysis">
        <div className="pickers">
          {sel(xk, setXk, t("Đại lượng em thay đổi (trục ngang)", "Quantity you change (horizontal)"))}
          {sel(yk, setYk, t("Đại lượng đo được (trục dọc)", "Quantity measured (vertical)"))}
        </div>
        <LineChart dots={{ points: records.map((r) => [r[xk], r[yk]]), color: "var(--accent)" }} series={curve ? [{ label: "fit", color: "var(--accent-2)", points: curve, dashed: true }] : []} xLabel={xc.label} yLabel={yc.label} caption={mode === "basic" ? t("Mỗi chấm là một lần đo của bạn. Đường nét đứt là quy luật mà máy tìm được.", "Each dot is one of your measurements. The dashed line is the pattern the computer found.") : undefined} />
        {records.length < 3 ? (
          <p className="muted">{t("Cần ít nhất 3 lần đo để máy tìm quy luật giúp bạn.", "You need at least 3 measurements for the computer to look for a pattern.")}</p>
        ) : xk === yk ? (
          <p className="muted">{t("Hãy chọn hai đại lượng khác nhau.", "Choose two different quantities.")}</p>
        ) : best ? (
          (() => {
            const rel = describeRelation(best, xc.label, yc.label, { xMax: Math.max(...xs), yMax: Math.max(...ys) });
            return (
              <div className={`fit ${rel.level}`}>
                <span className="fit-tag">{t("Máy nhận ra điều gì?", "What the computer found")}</span>
                <p className="fit-say">{p(rel.sentence)}</p>
                <p className="fit-q">{p(rel.quality)}</p>
                {mode === "advanced" && (
                  <div className="fit-tech">
                    <p className="fit-eq">
                      {best.kind === "linear" ? (
                        <>y = {fmt(best.a)}·x {best.b >= 0 ? "+" : "−"} {fmt(Math.abs(best.b))}</>
                      ) : (
                        <>y = {fmt(best.a)}·x<sup>{fmt(best.b, 2)}</sup></>
                      )}
                    </p>
                    <p className="muted small">
                      R² = {fmt(best.r2, 4)}
                      {lin && pow && ` · ${t("tuyến tính", "linear")} R² = ${fmt(lin.r2, 4)} · ${t("lũy thừa", "power")} R² = ${fmt(pow.r2, 4)}`}
                    </p>
                  </div>
                )}
                <p className="muted small">{t("Mẹo: mỗi lần đo chỉ đổi MỘT đại lượng, giữ nguyên các đại lượng còn lại.", "Tip: change only ONE quantity per measurement and keep the others fixed.")}</p>
              </div>
            );
          })()
        ) : (
          <p className="muted">{t("Số liệu chưa đủ khác nhau để tìm quy luật.", "The data do not vary enough to find a pattern.")}</p>
        )}
      </div>
    </div>
  );
}
