/** Read-only lookups over the routine and history. */
import { clock } from "@/core/lib/dates";
import { keyOf } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import type { Exercise, HistoryEntry, RoutineDay } from "./types";

export const GROUP_COLORS: Record<string, string> = {
  Pecho: "#ef5350", Espalda: "#3b7cf0", Hombro: "#e8a412", Bíceps: "#14a89c", Tríceps: "#8b5cf6",
  Cuádriceps: "#f07a22", Femorales: "#d4559f", Pantorrilla: "#3fa456", Abs: "#8a93a6",
};
export const DAY_COLORS: Record<string, string> = {
  Lunes: "#ff6a33", Martes: "#3b7cf0", Miércoles: "#14a89c", Jueves: "#8b5cf6", Viernes: "#e8a412", Sábado: "#d4559f", Domingo: "#8a93a6",
};
export const groupColor = (g: string) => GROUP_COLORS[g] || "var(--accent)";
export const dayColor = (d: string) => DAY_COLORS[d] || "#8a93a6";
export const dayShort = (d: string) => (d ? d.slice(0, 3) : "—");

/** Exercises shown when training: not switched off, and "only today" extras only on their date. */
export function activeOf(d: RoutineDay, today = clock.today()): Exercise[] {
  return d.ex.filter((e) => !e.off && !(e.extraDate && e.extraDate !== today));
}
export function groupNames(list: Exercise[]): string[] {
  const o: string[] = [];
  for (const e of list) {
    const g = e.group || "Otros";
    if (!o.includes(g)) o.push(g);
  }
  return o;
}
export function findExercise(data: AppData, id: string): Exercise | null {
  for (const d of data.days) for (const e of d.ex) if (e.id === id) return e;
  return null;
}
export function dayOfExercise(data: AppData, e: Exercise): string {
  return data.days.find((d) => d.ex.some((x) => x.id === e.id))?.name ?? "";
}
export function hist(data: AppData, name: string): HistoryEntry[] {
  return data.history[keyOf(name)] || [];
}
export function isAssisted(name: string): boolean {
  return /asistid/i.test(name || "");
}
/** Most recent session before today, preferring the same routine day (fatigue differs between days). */
export function lastSession(data: AppData, name: string, dayName: string, today = clock.today()): HistoryEntry | null {
  const h = hist(data, name);
  let any: HistoryEntry | null = null;
  for (let i = h.length - 1; i >= 0; i--) {
    if (h[i].date === today) continue;
    if (!any) any = h[i];
    if (!dayName || h[i].day === dayName) return h[i];
  }
  return any;
}
/** Heaviest weight before today (null for assisted machines, where less is better). */
export function bestBefore(data: AppData, name: string, today = clock.today()): number | null {
  if (isAssisted(name)) return null;
  let b: number | null = null;
  for (const s of hist(data, name)) if (s.date !== today && (b === null || s.kg > b)) b = s.kg;
  return b;
}
export function daysWithExercise(data: AppData, name: string): string[] {
  const k = keyOf(name), out: string[] = [];
  for (const d of data.days) for (const e of d.ex) if (keyOf(e.name) === k && !out.includes(d.name)) out.push(d.name);
  return out;
}
export function routineExercise(data: AppData, name: string): Exercise | null {
  const k = keyOf(name);
  for (const d of data.days) for (const e of d.ex) if (keyOf(e.name) === k) return e;
  return null;
}
export function groupOfEntry(data: AppData, s: HistoryEntry): string {
  if (s.group) return s.group;
  return routineExercise(data, s.instead || s.name)?.group ?? "Otros";
}
export function allEntries(data: AppData): HistoryEntry[] {
  return Object.values(data.history).flat();
}
export function entriesByDate(data: AppData): Record<string, HistoryEntry[]> {
  const map: Record<string, HistoryEntry[]> = {};
  for (const s of allEntries(data)) (map[s.date] ||= []).push(s);
  return map;
}
/** Every exercise name known (routine + history), for autocomplete. */
export function allExerciseNames(data: AppData): string[] {
  const seen = new Set<string>(), out: string[] = [];
  const add = (n: string) => {
    const k = keyOf(n);
    if (n && !seen.has(k)) { seen.add(k); out.push(n); }
  };
  for (const d of data.days) for (const x of d.ex) add(x.name);
  for (const h of Object.values(data.history)) if (h.length) add(h[h.length - 1].name);
  return out.sort((a, b) => a.localeCompare(b, "es"));
}
export interface KnownExercise { name: string; group: string; sets: number | string; reps: string }
/** Defaults for a name typed in a form: from the routine, else from its last session. */
export function knownExercise(data: AppData, name: string): KnownExercise | null {
  const k = keyOf(name);
  for (const d of data.days) for (const e of d.ex) if (keyOf(e.name) === k) return { group: e.group, sets: e.sets, reps: e.reps, name: e.name };
  const h = data.history[k];
  if (h && h.length) {
    const l = h[h.length - 1];
    return { group: l.group || groupOfEntry(data, l), sets: l.sets.length, reps: String(Math.max(...l.sets.map((x) => x[1]))), name: l.name };
  }
  return null;
}
export function knownGroups(data: AppData): string[] {
  const g = new Set(Object.keys(GROUP_COLORS));
  for (const d of data.days) for (const x of d.ex) if (x.group) g.add(x.group);
  return [...g];
}
