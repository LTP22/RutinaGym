/**
 * Mapping between AppData and the cloud table user_data(user_id, key, data, updated_at):
 *  - key "rutina"        → everything except the history (mainBody)
 *  - key "hist:YYYY-MM"  → { month, ex: { exerciseKey: HistoryEntry[] } } for that month
 * Splitting history by month keeps every row small no matter how many years of data there are.
 */
import { monthOf } from "@/core/lib/dates";
import { clone } from "@/core/lib/text";
import type { History, HistoryEntry } from "@/features/workout/domain/types";
import type { AppData } from "./schema";

export interface CloudRow { key: string; data: unknown; updated_at?: string }
export type MainBody = Omit<AppData, "history">;
export interface MonthBody { month: string; ex: History }

export function mainBody(d: AppData): MainBody {
  return clone({ version: 3, rest: d.rest, alert: d.alert, todayPick: d.todayPick || null, skipped: d.skipped || {}, body: d.body || [], aiAbout: d.aiAbout || "", started: d.started, days: d.days });
}
/** All months that have sessions → their row body. */
export function monthBodies(h: History): Record<string, MonthBody> {
  const out: Record<string, MonthBody> = {};
  for (const k of Object.keys(h))
    for (const s of h[k]) {
      const m = monthOf(s.date);
      const b = (out[m] ||= { month: m, ex: {} });
      (b.ex[k] ||= []).push(clone(s));
    }
  return out;
}
export interface ParsedRows { main: MainBody | null; history: History; months: Record<string, string>; newest: string }
/** Reads the rows of one user. `months` maps each month to its JSON, to know what the cloud has. */
export function parseRows(rows: CloudRow[]): ParsedRows {
  let main: MainBody | null = null, newest = "";
  const history: History = {}, months: Record<string, string> = {};
  for (const r of rows) {
    if (r.updated_at && r.updated_at > newest) newest = r.updated_at;
    if (r.key === "rutina") main = r.data as MainBody;
    else if (r.key.startsWith("hist:")) {
      const b = (r.data || {}) as Partial<MonthBody>;
      months[r.key.slice(5)] = JSON.stringify(r.data);
      for (const k of Object.keys(b.ex || {})) (history[k] ||= []).push(...clone(b.ex![k]));
    }
  }
  for (const k of Object.keys(history)) history[k].sort((a, b) => (a.date < b.date ? -1 : 1));
  return { main, history, months, newest };
}
/** Adds sessions that exist only in `other` (same exercise + date); with preferOther, other wins conflicts. */
export function mergeHistory(into: History, other: History, preferOther: boolean): void {
  for (const k of Object.keys(other)) {
    const mine = (into[k] ||= []);
    for (const s of other[k]) {
      const i = mine.findIndex((x: HistoryEntry) => x.date === s.date);
      if (i < 0) mine.push(s);
      else if (preferOther) mine[i] = s;
    }
    mine.sort((a, b) => (a.date < b.date ? -1 : 1));
  }
}
export const histCount = (h: History) => Object.values(h || {}).reduce((n, l) => n + (l || []).length, 0);
