/**
 * Every change the user can make to the routine or today's training, as a function that mutates
 * a draft of AppData. The store wraps them (immer); UI components never mutate data themselves.
 */
import { clock } from "@/core/lib/dates";
import { num } from "@/core/lib/format";
import { keyOf, uid } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import { freshSets, isDone, logFor, nameWithVariant, performed, recordHistory, setCount } from "./log";
import { activeOf, bestBefore, findExercise, knownExercise } from "./queries";
import type { Exercise } from "./types";

export type ToggleResult =
  | { kind: "missing"; field: "kg" | "reps" }
  | { kind: "unmarked" }
  | { kind: "marked"; pr: number | null; completed: boolean; nextId: string | null; name: string };

/** Tick / untick a set. `dayIdx` is the routine day on screen (marking another day picks it for today). */
export function toggleSet(data: AppData, id: string, si: number, kgText: string, repText: string, dayIdx: number): ToggleResult | null {
  const today = clock.today();
  const e = findExercise(data, id);
  if (!e) return null;
  const log = logFor(data, e, today);
  const s = log.sets[si];
  if (!s) return null;
  const name = performed(e, today), best = bestBefore(data, name, today);
  s.kg = num(kgText);
  s.reps = num(repText);
  if (!s.done && (s.kg === null || !s.reps)) return { kind: "missing", field: s.kg === null ? "kg" : "reps" };
  const wasPr = best !== null && (num(s.kg) ?? 0) > best;
  s.done = !s.done;
  if (s.done && dayIdx !== clock.todayIndex()) data.todayPick = { date: today, idx: dayIdx };
  recordHistory(data, e, today);
  if (!s.done) return { kind: "unmarked" };
  let completed = false, nextId: string | null = null;
  if (isDone(e, today)) {
    completed = true;
    const act = activeOf(data.days[dayIdx], today), at = act.findIndex((x) => x.id === e.id);
    for (let j = at + 1; j < act.length; j++) {
      logFor(data, act[j], today);
      if (!isDone(act[j], today)) { nextId = act[j].id; break; }
    }
  }
  return { kind: "marked", pr: wasPr ? s.kg : null, completed, nextId, name };
}

/** Typing a value. Changing kg fills the same weight into the following unticked sets. */
export function setSetValue(data: AppData, id: string, si: number, field: "kg" | "reps", value: number | null, commit: boolean): void {
  const e = findExercise(data, id);
  if (!e) return;
  const log = logFor(data, e);
  const st = log.sets[si];
  if (!st) return;
  st[field] = value;
  if (!commit) return;
  if (field === "kg") for (let j = si + 1; j < log.sets.length; j++) if (!log.sets[j].done) log.sets[j].kg = value;
  if (st.done) recordHistory(data, e);
}

export function swapExercise(data: AppData, id: string, otherName: string): void {
  const e = findExercise(data, id);
  if (!e) return;
  const log = logFor(data, e);
  log.sets.forEach((s) => (s.done = false));
  recordHistory(data, e);
  log.sub = keyOf(otherName) === keyOf(e.name) ? null : otherName;
  log.sets = freshSets(data, e, performed(e), log.sets.length);
}
export function undoSwap(data: AppData, id: string): void {
  const e = findExercise(data, id);
  if (!e) return;
  const log = logFor(data, e);
  log.sub = null;
  log.sets = freshSets(data, e, e.name, log.sets.length);
}

/** Pick the variant done today. Sets already ticked move to the new variant's history. */
export function changeVariant(data: AppData, id: string, v: string | null): void {
  const e = findExercise(data, id);
  if (!e) return;
  const log = logFor(data, e);
  if ((log.variant || null) === (v || null)) return;
  const done = log.sets.map((s) => s.done);
  if (done.some(Boolean)) {
    log.sets.forEach((s) => (s.done = false));
    recordHistory(data, e);
    log.variant = v;
    log.sets.forEach((s, i) => (s.done = done[i]));
    recordHistory(data, e);
  } else {
    log.variant = v;
    log.sets = freshSets(data, e, performed(e), log.sets.length);
  }
  e.lastVariant = v;
}

export function addSet(data: AppData, id: string): void {
  const e = findExercise(data, id);
  if (e) e.sets = setCount(e) + 1;
}
export function removeSet(data: AppData, id: string): void {
  const e = findExercise(data, id);
  if (!e || setCount(e) <= 1) return;
  e.sets = setCount(e) - 1;
  logFor(data, e);
  recordHistory(data, e);
}
export function setOff(data: AppData, id: string, off: boolean): void {
  const e = findExercise(data, id);
  if (!e) return;
  if (off) e.off = true;
  else delete e.off;
}

export interface ExerciseForm {
  name: string;
  group: string;
  sets: string;
  reps: string;
  kg: string;
  notes: string;
  variants: string;
  on: boolean;
  dayIdx: number;
}
export function parseVariants(text: string): string[] {
  const vs: string[] = [];
  for (const raw of text.split(",")) {
    const v = raw.trim();
    if (v && !vs.map(keyOf).includes(keyOf(v))) vs.push(v);
  }
  return vs;
}
/** Create (id = null) or update an exercise from the edit form. */
export function saveExercise(data: AppData, id: string | null, currentIdx: number, f: ExerciseForm): void {
  const today = clock.today();
  const fields = { name: f.name.trim(), group: f.group.trim() || "Otros", sets: parseInt(f.sets, 10) || 3, reps: f.reps.trim(), kg: num(f.kg), notes: f.notes.trim() };
  const vs = parseVariants(f.variants);
  const e = id ? findExercise(data, id) : null;
  if (e) {
    Object.assign(e, fields);
    if (f.on) delete e.off;
    else e.off = true;
    const untouched = e.log && e.log.date === today && !e.log.sets.some((x) => x.done);
    if (!vs.length) {
      delete e.variants;
      delete e.lastVariant;
      if (untouched) e.log!.variant = null;
    } else {
      e.variants = vs;
      if (untouched && !e.log!.sub && !vs.includes(e.log!.variant ?? "")) {
        e.log!.variant = vs[0];
        e.log!.sets = freshSets(data, e, nameWithVariant(e, vs[0]), e.log!.sets.length);
      }
    }
    const from = data.days[currentIdx];
    if (f.dayIdx !== currentIdx && from.ex.includes(e)) {
      from.ex.splice(from.ex.indexOf(e), 1);
      data.days[f.dayIdx].ex.push(e);
    }
  } else {
    const item: Exercise = { id: uid(), ...fields, ...(vs.length ? { variants: vs } : {}), ...(f.on ? {} : { off: true }) };
    insertByGroup(data.days[f.dayIdx].ex, item, false);
  }
}
function insertByGroup(list: Exercise[], item: Exercise, skipOff: boolean) {
  let at = -1;
  list.forEach((x, i) => { if ((!skipOff || !x.off) && x.group === item.group) at = i; });
  if (at >= 0) list.splice(at + 1, 0, item);
  else list.push(item);
}
export function moveExercise(data: AppData, dayIdx: number, id: string, dir: -1 | 1): void {
  const list = data.days[dayIdx].ex, i = list.findIndex((x) => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  const [x] = list.splice(i, 1);
  list.splice(j, 0, x);
}
export function deleteExercise(data: AppData, dayIdx: number, id: string): void {
  const list = data.days[dayIdx].ex, i = list.findIndex((x) => x.id === id);
  if (i >= 0) list.splice(i, 1);
}
/** Reorder among the active exercises of a day; hidden ones keep going after. */
export function reorderActive(data: AppData, dayIdx: number, from: number, to: number): void {
  const day = data.days[dayIdx], act = activeOf(day);
  if (from === to || !act[from]) return;
  const [moved] = act.splice(from, 1);
  act.splice(to, 0, moved);
  day.ex = act.concat(day.ex.filter((x) => !act.includes(x)));
}

export interface QuickAdd { name: string; group: string; sets: string; reps: string; where: "today" | "routine" }
/** "+ Agregar ejercicio": only for today, or permanently in this day. Returns the new id. */
export function quickAdd(data: AppData, dayIdx: number, q: QuickAdd): string {
  const k = knownExercise(data, q.name.trim());
  const item: Exercise = {
    id: uid(),
    name: k ? k.name : q.name.trim(),
    group: q.group.trim() || k?.group || "Otros",
    sets: parseInt(q.sets, 10) || 3,
    reps: q.reps.trim() || "12",
    kg: null,
    notes: "",
  };
  if (q.where === "today") item.extraDate = clock.today();
  insertByGroup(data.days[dayIdx].ex, item, true);
  return item.id;
}

export function pickToday(data: AppData, idx: number | null): void {
  data.todayPick = idx === null ? null : { date: clock.today(), idx };
}

/** Settings shortcut: target reps 12 everywhere except per-side exercises. Returns how many changed. */
export function countNot12(data: AppData): number {
  let n = 0;
  for (const d of data.days) for (const e of d.ex) if (String(e.reps).trim() !== "12" && !/lado/i.test(String(e.reps))) n++;
  return n;
}
export function setAll12Reps(data: AppData): void {
  const today = clock.today();
  for (const d of data.days)
    for (const e of d.ex) {
      if (String(e.reps).trim() === "12" || /lado/i.test(String(e.reps))) continue;
      e.reps = "12";
      if (e.log && e.log.date === today) e.log.sets.forEach((st) => { if (!st.done) st.reps = 12; });
    }
}
