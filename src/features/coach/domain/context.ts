/**
 * Builds the plain-text snapshot of the user's training that is sent to the AI with each question.
 * Keep it compact: it is the model's only source of truth about the user.
 */
import { addDays, clock, mondayOf, WEEK } from "@/core/lib/dates";
import type { AppData } from "@/data/schema";
import { changeText, fatigueInsights, summaryLines } from "@/features/progress/domain/analytics";
import { allEntries, groupOfEntry, isAssisted } from "@/features/workout/domain/queries";

export function coachContext(data: AppData, currentDayIdx: number, today = clock.today()): string {
  const L: string[] = [];
  L.push("Hoy: " + today + " (" + WEEK[clock.todayIndex()] + "). Día de rutina que tiene abierto: " + (data.days[currentDayIdx]?.name ?? "-") + ".");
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
  L.push("", "== HISTORIAL por ejercicio (fecha díaRutina: kg×reps por serie) ==");
  for (const h of Object.values(data.history)) {
    if (!h.length) continue;
    const last = h[h.length - 1];
    L.push(last.name + " [" + groupOfEntry(data, last) + "]" + (isAssisted(last.name) ? " (asistida: menos kg = mejor)" : ""));
    for (const x of h.slice(-15))
      L.push("  " + x.date + " " + (x.day || "?") + ": " + x.sets.map((st) => st[0] + "×" + st[1]).join(", ") + (x.instead ? " (en lugar de " + x.instead + ")" : "") + (x.of ? " (variante de " + x.of + ")" : ""));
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
