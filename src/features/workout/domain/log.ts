/** Today's log for each exercise and how it is written into the history. Functions mutate a draft. */
import { clock } from "@/core/lib/dates";
import { num, topReps } from "@/core/lib/format";
import { keyOf } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import { dayOfExercise, lastSession } from "./queries";
import type { Exercise, ExerciseLog, HistoryEntry, SetLog } from "./types";

export function setCount(e: Exercise): number {
  return Math.max(1, parseInt(String(e.sets), 10) || 3);
}
export function nameWithVariant(e: Exercise, v: string | null | undefined): string {
  return v ? e.name + " (" + v + ")" : e.name;
}
export function defaultVariant(e: Exercise): string | null {
  const vs = e.variants || [];
  if (!vs.length) return null;
  return e.lastVariant && vs.includes(e.lastVariant) ? e.lastVariant : vs[0];
}
/** Name actually performed today: the swap, the chosen variant, or the exercise itself. */
export function performed(e: Exercise, today = clock.today()): string {
  if (!e.log || e.log.date !== today) return e.name;
  return e.log.sub || nameWithVariant(e, e.log.variant);
}
/** New sets prefilled with the last session (same routine day first) or the target. */
export function freshSets(data: AppData, e: Exercise, name: string, n: number): SetLog[] {
  const last = lastSession(data, name, dayOfExercise(data, e));
  const out: SetLog[] = [];
  for (let i = 0; i < n; i++) {
    const ls = last && last.sets[i];
    const kg = ls ? ls[0] : last ? last.kg : name === e.name ? e.kg : null;
    const reps = ls ? ls[1] : topReps(e.reps);
    out.push({ kg: kg ?? null, reps: reps ?? null, done: false });
  }
  return out;
}
/** Returns today's log, creating or fixing it (date change, set count, removed variant). */
export function logFor(data: AppData, e: Exercise, today = clock.today()): ExerciseLog {
  const n = setCount(e);
  if (!e.log || e.log.date !== today) {
    const v0 = defaultVariant(e);
    e.log = { date: today, sub: null, variant: v0, sets: freshSets(data, e, nameWithVariant(e, v0), n) };
  }
  const log = e.log;
  if (!log.sub && e.variants && e.variants.length && !e.variants.includes(log.variant ?? "") && !log.sets.some((x) => x.done)) {
    log.variant = defaultVariant(e);
    log.sets = freshSets(data, e, nameWithVariant(e, log.variant), n);
  }
  while (log.sets.length < n) log.sets.push(freshSets(data, e, performed(e, today), n)[log.sets.length]);
  if (log.sets.length > n) log.sets.length = n;
  return log;
}
export function doneCount(e: Exercise, today = clock.today()): number {
  return e.log && e.log.date === today ? e.log.sets.filter((s) => s.done).length : 0;
}
export function isDone(e: Exercise, today = clock.today()): boolean {
  const l = e.log;
  return !!(l && l.date === today && l.sets.length && l.sets.every((s) => s.done));
}
/** Writes today's done sets of an exercise into the history (or removes today's entry if none). */
export function recordHistory(data: AppData, e: Exercise, today = clock.today()): void {
  if (!e.log) return;
  const name = performed(e, today), k = keyOf(name);
  const sets = e.log.sets.filter((s) => s.done && num(s.kg) !== null).map((s) => [num(s.kg)!, num(s.reps) || 0] as [number, number]);
  const h = data.history[k] || (data.history[k] = []);
  const idx = h.findIndex((x) => x.date === today);
  if (!sets.length) {
    if (idx >= 0) h.splice(idx, 1);
    if (!h.length) delete data.history[k];
    return;
  }
  const top = Math.max(...sets.map((s) => s[0]));
  const entry: HistoryEntry = { date: today, name, kg: top, sets, day: dayOfExercise(data, e), group: e.group || "" };
  if (e.log.sub) entry.instead = e.name;
  else if (name !== e.name) entry.of = e.name;
  if (idx >= 0) h[idx] = entry;
  else {
    h.push(entry);
    h.sort((a, b) => (a.date < b.date ? -1 : 1));
  }
  if (name === e.name) e.kg = top;
}
