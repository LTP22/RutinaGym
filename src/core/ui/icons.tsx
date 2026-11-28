/** Icon set (inline SVG, inherits currentColor). */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = (p: P, sw = 2): P => ({ viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: sw, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, ...p });

export const CheckIcon = (p: P) => <svg {...base(p, 3)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const ChevIcon = (p: P) => <svg className="chev" {...base(p, 2.2)}><path d="M6 9l6 6 6-6" /></svg>;
export const DotsIcon = (p: P) => <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden {...p}><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>;
export const ChartIcon = (p: P) => <svg {...base(p)}><path d="M4 19h16M5 15l4.5-4.5 3.5 3 6-6.5" /></svg>;
export const PlusIcon = (p: P) => <svg {...base(p, 2.2)}><path d="M12 5v14M5 12h14" /></svg>;
export const MinusIcon = (p: P) => <svg {...base(p, 2.2)}><path d="M5 12h14" /></svg>;
export const EditIcon = (p: P) => <svg {...base(p)}><path d="M4 20h4L19 9l-4-4L4 16v4z" /></svg>;
export const OffIcon = (p: P) => <svg {...base(p)}><circle cx="12" cy="12" r="8" /><path d="M6.5 17.5l11-11" /></svg>;
export const TimerIcon = (p: P) => <svg {...base(p, 2.2)}><circle cx="12" cy="13" r="7.5" /><path d="M12 9.5V13l2.5 1.5M10 2.5h4" /></svg>;
export const TrophyIcon = (p: P) => <svg {...base(p)}><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" /></svg>;
export const SendIcon = (p: P) => <svg {...base(p, 2.2)}><path d="M5 12h13M13 6l6 6-6 6" /></svg>;
export const BrandMark = ({ big }: { big?: boolean }) => (
  <span className={"brand-mark" + (big ? " big" : "")} aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" /></svg>
  </span>
);
/* tab bar */
export const TrainIcon = (p: P) => <svg {...base(p)}><path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12" /></svg>;
export const CalendarIcon = (p: P) => <svg {...base(p)}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
export const ProgressIcon = (p: P) => <svg {...base(p)}><path d="M4 19h16M5 15l4.5-4.5 3.5 3 6-6.5" /><path d="M15 7h4v4" /></svg>;
export const SparkleIcon = (p: P) => <svg {...base(p)}><path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9z" /><path d="M18.5 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" /></svg>;
export const SettingsIcon = (p: P) => <svg {...base(p)}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>;
