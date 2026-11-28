/** Editing the history directly (calendar "Registrar", "Borrar" in a session). */
import { keyOf } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import { knownExercise } from "./queries";
import type { HistoryEntry, SetTuple } from "./types";

export interface PastForm { name: string; day: string; group: string; sets: SetTuple[] }

export function findEntry(data: AppData, name: string, date: string): HistoryEntry | null {
  return (data.history[keyOf(name)] || []).find((s) => s.date === date) ?? null;
}
/** Saves (creates or replaces) the session of an exercise on a past date. */
export function savePastEntry(data: AppData, date: string, f: PastForm): "created" | "updated" {
  const kn = knownExercise(data, f.name), k = keyOf(f.name);
  const h = data.history[k] || (data.history[k] = []);
  const i = h.findIndex((s) => s.date === date);
  const prev = i >= 0 ? h[i] : null;
  const entry: HistoryEntry = {
    date,
    name: kn ? kn.name : f.name.trim(),
    kg: Math.max(...f.sets.map((x) => x[0])),
    sets: f.sets,
    day: f.day,
    group: f.group.trim() || kn?.group || "Otros",
  };
  if (prev?.instead) entry.instead = prev.instead;
  if (prev?.of) entry.of = prev.of;
  if (i >= 0) { h[i] = entry; return "updated"; }
  h.push(entry);
  h.sort((a, b) => (a.date < b.date ? -1 : 1));
  return "created";
}
export function deleteEntry(data: AppData, key: string, date: string): void {
  const h = data.history[key];
  if (!h) return;
  const i = h.findIndex((s) => s.date === date);
  if (i >= 0) h.splice(i, 1);
  if (!h.length) delete data.history[key];
}
