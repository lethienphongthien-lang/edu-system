interface Props {
  label: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  digits?: number;
  onChange: (v: number) => void;
}

export function Slider({ label, unit, value, min, max, step = 1, digits, onChange }: Props) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="field">
      <span className="field-head">
        <span>{label}</span>
        <output>
          {digits !== undefined ? value.toFixed(digits) : value}
          {unit && <small> {unit}</small>}
        </output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} style={{ "--pct": `${pct}%` } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

interface SegProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}

export function Segmented<T extends string | number>({ label, value, options, onChange }: SegProps<T>) {
  return (
    <div className="field">
      <span className="field-head">
        <span>{label}</span>
      </span>
      <div className="seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} className={o.value === value ? "on" : ""} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
