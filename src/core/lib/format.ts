/** Parsing and display helpers (Spanish number format: comma decimals, dot thousands). */

/** Parses "62,5" / "62.5" / 62.5 into a number; empty or invalid → null. */
export function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(",", ".").trim();
  if (s === "" || isNaN(Number(s))) return null;
  return Number(s);
}
/** 62.5 → "62,5"; null → "". */
export function fmt(v: number | string | null | undefined): string {
  return v === null || v === undefined || v === "" ? "" : String(v).replace(".", ",");
}
/** 28450 → "28.450" */
export function thousands(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
/** Volume label: ≥10.000 shown in tonnes ("28t"). */
export function volLabel(v: number): string {
  return v >= 10000 ? fmt(Math.round(v / 100) / 10) + "t" : thousands(v);
}
/** "8-12" → 12, "10 c/lado" → 10 */
export function topReps(reps: string | number | null | undefined): number | null {
  const m = String(reps ?? "").match(/\d+/g);
  return m ? Number(m[m.length - 1]) : null;
}
/** mm:ss for the rest timer. */
export function mmss(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
