/** Which routine days were trained this week, what is pending, what was skipped. */
import { addDays, clock, mondayOf } from "@/core/lib/dates";
import { keyOf } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import { activeOf } from "./queries";

export interface WeekInfo {
  monKey: string;
  /** Day name → done (a set marked in more than half of its exercises). */
  did: Record<string, boolean>;
  prog: Record<string, { n: number; total: number }>;
  /** Indexes of past days this week not done and not skipped. */
  pending: number[];
  skipped: string[];
  /** Day name → exercise keys with at least one set this week (a swap/variant counts for the original). */
  marked: Record<string, Record<string, 1>>;
}

export function weekInfo(data: AppData, today = clock.today()): WeekInfo {
  const monKey = mondayOf(today), todayIdx = clock.todayIndex();
  const marked: WeekInfo["marked"] = {};
  for (const h of Object.values(data.history))
    for (const s of h) if (s.date >= monKey && s.date <= today && s.day) (marked[s.day] ||= {})[keyOf(s.instead || s.of || s.name)] = 1;
  const did: WeekInfo["did"] = {}, prog: WeekInfo["prog"] = {};
  let pending: number[] = [];
  data.days.forEach((d, i) => {
    const act = activeOf(d, today);
    if (!act.length) return;
    const m = marked[d.name] || {}, n = act.filter((e) => m[keyOf(e.name)]).length;
    prog[d.name] = { n, total: act.length };
    if (n / act.length > 0.5) did[d.name] = true;
    else if (i < todayIdx && addDays(monKey, i) >= (data.started || today)) pending.push(i);
  });
  const skipped = data.skipped[monKey] || [];
  pending = pending.filter((i) => !skipped.includes(data.days[i].name));
  return { did, prog, pending, skipped, monKey, marked };
}

export function setSkip(data: AppData, dayName: string, on: boolean, today = clock.today()): void {
  const monKey = mondayOf(today);
  const list = data.skipped[monKey] || (data.skipped[monKey] = []);
  const at = list.indexOf(dayName);
  if (on && at < 0) list.push(dayName);
  if (!on && at >= 0) list.splice(at, 1);
  if (!list.length) delete data.skipped[monKey];
  for (const k of Object.keys(data.skipped).sort().slice(0, -8)) delete data.skipped[k]; // keep the last 8 weeks
}
