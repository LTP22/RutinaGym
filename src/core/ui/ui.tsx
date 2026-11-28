/** Small presentational building blocks used across features. */
import { useEffect, useState, type ReactNode } from "react";
import { fmt } from "@/core/lib/format";

export function Panel({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLElement>) {
  return <section className={"panel" + (className ? " " + className : "")} {...rest}>{children}</section>;
}
export function Stat({ label, value, sub, subClass }: { label: string; value: ReactNode; sub?: ReactNode; subClass?: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <b className="wide num">{value}</b>
      {sub !== undefined && <small className={"dl" + (subClass ? " " + subClass : "")}>{sub}</small>}
    </div>
  );
}
export const Dot = ({ color }: { color: string }) => <span className="group-dot" style={{ background: color }} />;
export const DayDot = () => <i className="ddot" />;

/** Sets as tiles: reps big, kg small. With `cmp` each set is coloured up/down vs the previous session. */
export function SetChips({ sets, cmp }: { sets: [number, number][]; cmp?: [number, number][] | null }) {
  return (
    <div className="chips-row">
      {sets.map((x, i) => {
        let cls = "";
        const p = cmp?.[i];
        if (p) {
          if (x[0] > p[0] || (x[0] === p[0] && x[1] > p[1])) cls = " up";
          else if (x[0] < p[0] || (x[0] === p[0] && x[1] < p[1])) cls = " down";
        }
        return (
          <span key={i} className={"schip" + cls}>
            <b className="wide num">{x[1]}</b>
            <small className="num">{fmt(x[0])} kg</small>
          </span>
        );
      })}
    </div>
  );
}

/** Horizontally scrollable filter chips with an "all" option. */
export function ChipRow<T extends string>({ label, allLabel, items, value, color, onChange }: { label: string; allLabel: string; items: T[]; value: T | "all"; color: (v: T) => string; onChange: (v: T | "all") => void }) {
  return (
    <div className="fchips" role="group" aria-label={label}>
      <button type="button" className="fchip" aria-pressed={value === "all"} onClick={() => onChange("all")}>{allLabel}</button>
      {items.map((v) => (
        <button key={v} type="button" className="fchip" aria-pressed={value === v} onClick={() => onChange(v)}>
          <i className="ddot" style={{ ["--dc" as string]: color(v) }} />
          {v}
        </button>
      ))}
    </div>
  );
}

/** A button that needs a second tap to confirm (delete, restore…). */
export function ConfirmButton({ className, label, armedLabel, onConfirm, timeout = 3000 }: { className?: string; label: string; armedLabel: string; onConfirm: () => void; timeout?: number }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), timeout);
    return () => clearTimeout(t);
  }, [armed, timeout]);
  return (
    <button type="button" className={(className || "") + (armed ? " armed" : "")} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? armedLabel : label}
    </button>
  );
}
