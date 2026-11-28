/** Progress maths: strength estimates, session comparisons, summary, suggestions. Pure functions. */
import { addDays, clock, mondayOf, type DateKey } from "@/core/lib/dates";
import { fmt, topReps } from "@/core/lib/format";
import { keyOf } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import { activeOf, allEntries, groupOfEntry, isAssisted, routineExercise } from "@/features/workout/domain/queries";
import type { HistoryEntry } from "@/features/workout/domain/types";
import type { WeekInfo } from "@/features/workout/domain/week";

/** Epley estimate of the 1-rep max (reps capped at 12). */
export const e1rm = (kg: number, reps: number) => (reps > 0 ? kg * (1 + Math.min(reps, 12) / 30) : kg);
export const sessionVol = (s: HistoryEntry) => s.sets.reduce((a, x) => a + x[0] * x[1], 0);
export const sessionE1rm = (s: HistoryEntry) => Math.max(...s.sets.map((x) => e1rm(x[0], x[1])));
const totalReps = (s: HistoryEntry) => s.sets.reduce((a, x) => a + x[1], 0);
export const dayOfEntry = (s: HistoryEntry) => s.day || "";

export interface Change { dir: -1 | 0 | 1; pct: number; reps?: number }

/** Compares two sessions of the same exercise; for assisted machines less weight is better. */
export function compareSessions(prev: HistoryEntry, now: HistoryEntry, assisted: boolean): Change {
  const rP = totalReps(prev), rN = totalReps(now);
  let r: Change;
  if (assisted) {
    if (now.kg < prev.kg) r = { dir: 1, pct: Math.round(((prev.kg - now.kg) / prev.kg) * 100) };
    else if (now.kg > prev.kg) r = { dir: -1, pct: -Math.round(((now.kg - prev.kg) / prev.kg) * 100) };
    else { const d = rN - rP; r = { dir: d >= 2 ? 1 : d <= -2 ? -1 : 0, pct: rP ? Math.round((d / rP) * 100) : 0 }; }
  } else {
    const eP = sessionE1rm(prev), eN = sessionE1rm(now), pct = eP ? ((eN - eP) / eP) * 100 : 0;
    if (Math.abs(pct) < 2) {
      const d2 = rN - rP;
      r = now.kg === prev.kg && Math.abs(d2) >= 3 ? { dir: d2 > 0 ? 1 : -1, pct: Math.round(pct) } : { dir: 0, pct: Math.round(pct) };
    } else r = { dir: pct > 0 ? 1 : -1, pct: Math.round(pct) };
  }
  r.reps = rN - rP;
  return r;
}
export function changeText(c: Change): string {
  if (c.dir > 0) return c.pct ? "Mejoró " + Math.abs(c.pct) + "%" : "Mejoró +" + Math.abs(c.reps || 0) + " reps";
  if (c.dir < 0) return c.pct ? "Bajó " + Math.abs(c.pct) + "%" : "Bajó " + Math.abs(c.reps || 0) + " reps";
  return "Igual";
}

/** 3 sessions in a row without beating the best weight before them. */
export function stalled(h: HistoryEntry[]): boolean {
  if (h.length < 4) return false;
  const before = Math.max(...h.slice(0, -3).map((x) => x.kg));
  return h.slice(-3).every((x) => x.kg <= before);
}
/** Sessions that set a new weight record. */
export function prList(h: HistoryEntry[]): HistoryEntry[] {
  if (h.length && isAssisted(h[0].name)) return [];
  let best = -Infinity;
  const out: HistoryEntry[] = [];
  h.forEach((s, i) => {
    if (i > 0 && s.kg > best) out.push(s);
    if (s.kg > best) best = s.kg;
  });
  return out;
}

export interface SummaryLine {
  k: string; day: string; name: string; group: string;
  now: HistoryEntry; prev: HistoryEntry; first: HistoryEntry; n: number;
  c: Change; total: Change; stalled: boolean; assisted: boolean;
}
/** Last session vs the previous one of the same routine day, for exercises done in the last 3 weeks. */
export function summaryLines(data: AppData, today = clock.today()): SummaryLine[] {
  const cutoff = addDays(today, -21), lines: SummaryLine[] = [];
  for (const k of Object.keys(data.history)) {
    const byDay: Record<string, HistoryEntry[]> = {};
    for (const s of data.history[k]) (byDay[dayOfEntry(s)] ||= []).push(s);
    for (const d of Object.keys(byDay)) {
      const hd = byDay[d];
      if (hd.length < 2 || hd[hd.length - 1].date < cutoff) continue;
      const now = hd[hd.length - 1], prev = hd[hd.length - 2], first = hd[0], assisted = isAssisted(now.name);
      lines.push({
        k, day: d, name: now.name, group: groupOfEntry(data, now), now, prev, first, n: hd.length,
        c: compareSessions(prev, now, assisted), total: compareSessions(first, now, assisted), stalled: !assisted && stalled(hd), assisted,
      });
    }
  }
  return lines;
}
export interface Verdict { c: "good" | "bad" | "mid"; t: string; s: string }
export function verdictOf(lines: SummaryLine[]): Verdict {
  const share = (f: (l: SummaryLine) => boolean) => lines.filter(f).length / lines.length;
  const up = share((l) => l.c.dir > 0), down = share((l) => l.c.dir < 0);
  if (up >= 0.5 && down <= 0.25) return { c: "good", t: "Vas mejorando", s: "La mayoría de tus ejercicios subieron respecto de la vez anterior." };
  if (down >= 0.35) return { c: "bad", t: "Vienes bajando", s: "Varios ejercicios rindieron menos que la vez anterior. Revisa descanso entre series, sueño y si el déficit está siendo muy agresivo." };
  if (up >= down) return { c: "mid", t: "Progreso lento pero firme", s: "Mejoras en algunos y te mantienes en otros. En déficit, sostener la fuerza ya es una buena señal." };
  return { c: "mid", t: "Más bien estancado", s: "Pocos ejercicios subieron. Prioriza completar las reps antes de subir peso y descansa 2-3 min en los básicos." };
}
export interface GroupTrend { group: string; up: number; down: number; flat: number; dir: -1 | 0 | 1 }
export function groupTrends(lines: SummaryLine[]): GroupTrend[] {
  const g: Record<string, { up: number; down: number; flat: number; pct: number; n: number }> = {};
  for (const l of lines) {
    const x = (g[l.group] ||= { up: 0, down: 0, flat: 0, pct: 0, n: 0 });
    x.n++; x.pct += l.c.pct;
    if (l.c.dir > 0) x.up++; else if (l.c.dir < 0) x.down++; else x.flat++;
  }
  return Object.keys(g)
    .sort((a, b) => g[b].pct / g[b].n - g[a].pct / g[a].n)
    .map((name) => {
      const x = g[name], avg = Math.round(x.pct / x.n);
      const dir = x.up > x.down ? 1 : x.down > x.up ? -1 : avg >= 2 ? 1 : avg <= -2 ? -1 : 0;
      return { group: name, up: x.up, down: x.down, flat: x.flat, dir };
    });
}
export interface Fatigue { k: string; name: string; strong: string; weak: string; gap: number }
/** Same exercise on two routine days: is one day consistently weaker? (fatigue, not regression) */
export function fatigueInsights(data: AppData): Fatigue[] {
  const out: Fatigue[] = [];
  for (const k of Object.keys(data.history)) {
    const h = data.history[k], byDay: Record<string, HistoryEntry[]> = {};
    for (const s of h) if (dayOfEntry(s)) (byDay[dayOfEntry(s)] ||= []).push(s);
    const ds = Object.keys(byDay);
    if (ds.length < 2 || isAssisted(h[0].name)) continue;
    const avg = ds.map((d) => { const xs = byDay[d].slice(-2); return { d, v: xs.reduce((a, s) => a + sessionE1rm(s), 0) / xs.length }; });
    avg.sort((a, b) => b.v - a.v);
    const gap = Math.round(((avg[0].v - avg[avg.length - 1].v) / avg[0].v) * 100);
    if (gap >= 8) out.push({ k, name: h[h.length - 1].name, strong: avg[0].d, weak: avg[avg.length - 1].d, gap });
  }
  return out.sort((a, b) => b.gap - a.gap);
}

export interface Suggestion { title: string; text: string }
/** What to do next session, from the sessions of one routine day. */
export function suggestion(data: AppData, h: HistoryEntry[]): Suggestion {
  const last = h[h.length - 1];
  if (isAssisted(last.name)) {
    const mr = Math.min(...last.sets.map((x) => x[1])), ea = routineExercise(data, last.name);
    const hiA = (ea ? topReps(ea.reps) : 12) || 12;
    if (mr >= hiA)
      return { title: "Baja la asistencia a " + fmt(Math.max(0, Math.round((last.kg - (last.kg > 20 ? 5 : 2.5)) * 10) / 10)) + " kg", text: "Completaste " + hiA + " reps en todas las series con " + fmt(last.kg) + " kg de ayuda. Menos ayuda = más fuerza." };
    return { title: "Mantén " + fmt(last.kg) + " kg de asistencia", text: "Sigue con la misma ayuda hasta hacer " + hiA + " reps en todas las series; después bájala." };
  }
  const e = routineExercise(data, last.name);
  const tgt = e ? String(e.reps || "") : "";
  const nums = (tgt.match(/\d+/g) || []).map(Number), lo = nums.length ? nums[0] : null, hi = nums.length ? nums[nums.length - 1] : null;
  const step = last.kg >= 30 ? 2.5 : last.kg >= 10 ? 2 : 1;
  const minReps = Math.min(...last.sets.filter((x) => x[0] === last.kg).map((x) => x[1]));
  if (hi === null) return { title: "Repite " + fmt(last.kg) + " kg y suma una rep", text: "Agrega reps objetivo al ejercicio (Editar) para recibir sugerencias más precisas." };
  const rangeTxt = lo === hi ? hi + " reps" : lo + "-" + hi + " reps";
  if (lo !== null && minReps <= lo - 4) {
    const lighter = last.sets.filter((x) => x[0] < last.kg);
    const down = lighter.length ? Math.max(...lighter.map((x) => x[0])) : Math.round((last.kg - step) * 10) / 10;
    return { title: "Baja a " + fmt(down) + " kg", text: "Con " + fmt(last.kg) + " kg llegaste a " + minReps + " reps, lejos de " + rangeTxt + ". Con " + fmt(down) + " kg vas a poder completar las series y progresar desde ahí." };
  }
  if (minReps >= hi) return { title: "Sube a " + fmt(Math.round((last.kg + step) * 10) / 10) + " kg", text: "La última vez completaste " + hi + " reps en todas las series con " + fmt(last.kg) + " kg. Toca subir el peso y apuntar a " + lo + " reps." };
  if (lo !== null && minReps < lo) return { title: "Quédate en " + fmt(last.kg) + " kg", text: "Hiciste " + minReps + " reps en alguna serie, menos que " + lo + ". Repite el peso hasta llegar a " + rangeTxt + " en todas las series." };
  return { title: "Repite " + fmt(last.kg) + " kg, suma 1 rep", text: "Estás dentro del rango (" + tgt + "). Cuando hagas " + hi + " reps en todas las series, sube el peso." };
}

export interface WeekStats { days: number; sets: number; vol: number }
export function weekStats(data: AppData, mon: DateKey, uptoIdx = 6): WeekStats {
  const end = addDays(mon, uptoIdx), days = new Set<string>();
  let sets = 0, vol = 0;
  for (const s of allEntries(data)) if (s.date >= mon && s.date <= end) { days.add(s.date); sets += s.sets.length; vol += sessionVol(s); }
  return { days: days.size, sets, vol };
}
export interface MuscleRow { group: string; done: number; planned: number }
/** Sets per muscle this week (Mon–Sun) plus what the routine still plans for days not done or skipped. */
export function muscleWeek(data: AppData, wk: WeekInfo, today = clock.today()): MuscleRow[] {
  const mon = mondayOf(today), end = addDays(mon, 6), done: Record<string, number> = {}, plan: Record<string, number> = {};
  for (const s of allEntries(data)) if (s.date >= mon && s.date <= end) { const g = groupOfEntry(data, s); done[g] = (done[g] || 0) + s.sets.length; }
  for (const d of data.days) {
    if (wk.did[d.name] || wk.skipped.includes(d.name)) continue;
    const m = wk.marked[d.name] || {};
    for (const e of activeOf(d, today)) if (!m[keyOf(e.name)]) plan[e.group] = (plan[e.group] || 0) + (parseInt(String(e.sets), 10) || 0);
  }
  const groups: string[] = [];
  for (const d of data.days) for (const e of activeOf(d, today)) if (!groups.includes(e.group)) groups.push(e.group);
  for (const g of Object.keys(done)) if (!groups.includes(g)) groups.push(g);
  return groups.map((g) => ({ group: g, done: done[g] || 0, planned: plan[g] || 0 }));
}
export const volumeClass = (n: number) => (n === 0 ? "zero" : n < 10 ? "low" : n <= 20 ? "inrange" : "high");

export interface MuscleSession { entry: HistoryEntry; prev: HistoryEntry | null }
export interface MuscleWeekDetail { mon: DateKey; sun: DateKey; byDate: { date: DateKey; items: MuscleSession[] }[]; sets: number; vol: number; exercises: number; pending: { day: string; name: string; sets: number }[] }
/** Every set of one muscle in one week (newest day first), and what the routine still plans for it. */
export function muscleWeekDetail(data: AppData, group: string, weeksAgo: number, wk: WeekInfo | null, today = clock.today()): MuscleWeekDetail {
  const mon = addDays(mondayOf(today), -7 * weeksAgo), sun = addDays(mon, 6);
  const list = allEntries(data).filter((s) => s.date >= mon && s.date <= sun && groupOfEntry(data, s) === group);
  const dates = [...new Set(list.map((s) => s.date))].sort().reverse();
  const byDate = dates.map((date) => ({
    date,
    items: list.filter((s) => s.date === date).map((entry) => {
      const prevs = (data.history[keyOf(entry.name)] || []).filter((x) => x.date < entry.date && (!entry.day || x.day === entry.day));
      return { entry, prev: prevs[prevs.length - 1] || null };
    }),
  }));
  const pending: MuscleWeekDetail["pending"] = [];
  if (weeksAgo === 0 && wk)
    for (const d of data.days) {
      if (wk.did[d.name] || wk.skipped.includes(d.name)) continue;
      const m = wk.marked[d.name] || {};
      for (const e of activeOf(d, today)) if (e.group === group && !m[keyOf(e.name)]) pending.push({ day: d.name, name: e.name, sets: parseInt(String(e.sets), 10) || 0 });
    }
  return { mon, sun, byDate, sets: list.reduce((a, s) => a + s.sets.length, 0), vol: list.reduce((a, s) => a + sessionVol(s), 0), exercises: new Set(list.map((s) => keyOf(s.name))).size, pending };
}
