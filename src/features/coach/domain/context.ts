/**
 * Builds the plain-text snapshot of the user's training that is sent to the AI with each question.
 * Keep it compact: it is the model's only source of truth about the user.
 */
import { addDays, clock, mondayOf, parseKey, WEEKDAYS } from "@/core/lib/dates";
import type { AppData } from "@/data/schema";
import { changeText, fatigueInsights, summaryLines } from "@/features/progress/domain/analytics";
import { allEntries, groupOfEntry, isAssisted } from "@/features/workout/domain/queries";
import type { HistoryEntry } from "@/features/workout/domain/types";

/** "2026-11-28 (sábado)" — the calendar date and its weekday, never confused with the routine day. */
const dateLabel = (k: string) => k + " (" + WEEKDAYS[parseKey(k).getDay()].toLowerCase() + ")";
const setsText = (x: HistoryEntry) => x.sets.map((st) => st[0] + "kg×" + st[1]).join(", ");

export function coachContext(data: AppData, currentDayIdx: number, today = clock.today()): string {
  const L: string[] = [];
  L.push("HOY es " + dateLabel(today) + ". Día de rutina abierto en la app: " + (data.days[currentDayIdx]?.name ?? "-") + ".");
  L.push("Nota: cada sesión tiene una FECHA (día del calendario) y un DÍA DE RUTINA (qué rutina hizo, ej. la del miércoles hecha un sábado). No los confundas.");
  // what was done today, computed by the app (the model must not reconstruct it)
  const done = allEntries(data).filter((x) => x.date === today);
  L.push("", "== LO QUE HIZO HOY (" + dateLabel(today) + ") ==");
  if (!done.length) L.push("Todavía no registró ninguna serie hoy.");
  for (const x of done) L.push("  " + x.name + " [rutina del " + (x.day || "?") + "]: " + setsText(x) + (x.instead ? " (en lugar de " + x.instead + ")" : ""));
  if (data.started) L.push("Empezó a usar la app: " + data.started + ".");
  L.push("Sobre el usuario: " + (data.aiAbout.trim() || "(no lo completó)"));
  if (data.body.length) L.push("Peso corporal (fecha kg): " + data.body.slice(-20).map((b) => b.d + " " + b.kg).join(", "));
  L.push("", "== RUTINA (series × reps, peso de trabajo actual) ==");
  for (const d of data.days) {
    const ex = d.ex.filter((e) => !e.extraDate);
    L.push(d.name + (ex.length ? ":" : ": descanso"));
    ex.forEach((e, i) =>
      L.push(
        "  " + (i + 1) + ". " + e.name + " [" + (e.group || "Otros") + "] " + e.sets + "×" + e.reps +
          (e.kg !== null && e.kg !== undefined ? " @ " + e.kg + " kg" : "") +
          (e.variants?.length ? " · variantes: " + e.variants.join(", ") : "") +
          (e.notes ? " · nota: " + e.notes : "") +
          (e.off ? " · (DESACTIVADO)" : ""),
      ),
    );
  }
  const skipped = Object.keys(data.skipped).filter((k) => k >= addDays(today, -30));
  if (skipped.length) L.push("Semanas con días salteados (lunes): " + skipped.map((k) => k + ": " + data.skipped[k].join(", ")).join("; "));
  // last session of each routine day, in the order it was done
  L.push("", "== ÚLTIMA SESIÓN DE CADA DÍA DE RUTINA ==");
  for (const d of data.days) {
    const ent = allEntries(data).filter((x) => x.day === d.name);
    if (!ent.length) continue;
    const last = ent.reduce((a, x) => (x.date > a ? x.date : a), "");
    L.push("Rutina del " + d.name + " — hecha el " + dateLabel(last) + ":");
    for (const x of ent.filter((y) => y.date === last)) L.push("  " + x.name + ": " + setsText(x));
  }
  L.push("", "== HISTORIAL COMPLETO por ejercicio (fecha · rutina del día: kg×reps de cada serie) ==");
  for (const h of Object.values(data.history)) {
    if (!h.length) continue;
    const last = h[h.length - 1];
    L.push(last.name + " [" + groupOfEntry(data, last) + "]" + (isAssisted(last.name) ? " (asistida: menos kg = mejor)" : ""));
    for (const x of h.slice(-15))
      L.push("  " + dateLabel(x.date) + " · rutina del " + (x.day || "?") + ": " + setsText(x) + (x.instead ? " (en lugar de " + x.instead + ")" : "") + (x.of ? " (variante de " + x.of + ")" : ""));
  }
  const mon = mondayOf(today), per: Record<string, number> = {};
  for (const x of allEntries(data)) if (x.date >= mon && x.date <= today) { const g = groupOfEntry(data, x); per[g] = (per[g] || 0) + x.sets.length; }
  L.push("", "== SERIES POR MÚSCULO esta semana (desde el lunes " + mon + ") ==", Object.keys(per).map((g) => g + ": " + per[g]).join(", ") || "ninguna todavía");
  const lines = summaryLines(data, today);
  if (lines.length) {
    L.push("", "== RESUMEN AUTOMÁTICO (última sesión vs la anterior del mismo día) ==");
    for (const l of lines) L.push("  " + l.name + " (" + (l.day || "?") + "): " + changeText(l.c) + (l.stalled ? " · estancado 3 sesiones" : ""));
  }
  for (const f of fatigueInsights(data).slice(0, 5)) L.push("  Cansancio: " + f.name + " rinde " + f.gap + "% menos el " + f.weak + " que el " + f.strong + ".");
  return L.join("\n");
}
