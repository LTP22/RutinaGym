/** Calendar helpers. Dates are stored as local "YYYY-MM-DD" keys (string-comparable). */

export const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
/** JS weekday order (0 = Sunday). */
export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
/** Routine week order (Monday first). */
export const WEEK = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export type DateKey = string;

export function dateKey(d: Date): DateKey {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
export function keyFromParts(y: number, m0: number, d: number): DateKey {
  return dateKey(new Date(y, m0, d));
}
export function parseKey(k: DateKey): Date {
  const p = k.split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}
export function addDays(k: DateKey, n: number): DateKey {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
export function mondayOf(k: DateKey): DateKey {
  const d = parseKey(k);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dateKey(d);
}
/** Monday-based weekday index: 0 = Monday … 6 = Sunday. */
export function weekIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}
export function monthOf(k: DateKey): string {
  return String(k).slice(0, 7);
}
/** "21 nov" */
export function fmtDate(k: DateKey): string {
  const p = k.split("-");
  return Number(p[2]) + " " + MONTHS[Number(p[1]) - 1].slice(0, 3).toLowerCase();
}

/**
 * The app's notion of "today". Read through this module so tests can pin the date
 * and so the whole app agrees on one value while it stays open.
 */
let pinned: Date | null = null;
export const clock = {
  now(): Date {
    return pinned ? new Date(pinned) : new Date();
  },
  today(): DateKey {
    return dateKey(clock.now());
  },
  todayIndex(): number {
    return weekIndex(clock.now());
  },
  /** Tests only. */
  pin(d: Date | null) {
    pinned = d;
  },
};
