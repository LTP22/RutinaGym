import { addDays, clock } from "@/core/lib/dates";
import type { AppData } from "@/data/schema";
import type { BodyEntry } from "./types";

/** Saves today's body weight. Returns false if the value is not a plausible weight. */
export function saveBodyWeight(data: AppData, kg: number | null, today = clock.today()): boolean {
  if (kg === null || kg < 30 || kg > 250) return false;
  const i = data.body.findIndex((b) => b.d === today);
  if (i >= 0) data.body[i].kg = kg;
  else data.body.push({ d: today, kg });
  data.body.sort((a, b) => (a.d < b.d ? -1 : 1));
  return true;
}
/** 7-day average ending at entry idx: the number that matters (daily weight swings with water and sodium). */
export function avg7(body: BodyEntry[], idx: number): number {
  const end = body[idx].d, start = addDays(end, -6), xs = body.filter((b) => b.d >= start && b.d <= end);
  return xs.reduce((a, b) => a + b.kg, 0) / xs.length;
}
export interface BodyStats { last: number; avg: number; weekly: number | null; advice: string | null }
export function bodyStats(body: BodyEntry[]): BodyStats | null {
  if (!body.length) return null;
  const lastI = body.length - 1, avg = avg7(body, lastI);
  let ref: number | null = null;
  for (let i = lastI; i >= 0; i--) if (body[i].d <= addDays(body[lastI].d, -7)) { ref = avg7(body, i); break; }
  const weekly = ref === null ? null : Math.round((avg - ref) * 10) / 10;
  const advice = weekly === null ? null
    : weekly <= -1 ? "Estás bajando más de 1 kg por semana: es rápido para no perder fuerza. Considera sumar ~150 kcal."
    : weekly < -0.2 ? "Buen ritmo de definición (entre 0,2 y 1 kg por semana)."
    : weekly <= 0.2 ? "Peso estable esta semana. Si sigue así 2 semanas y la cintura no baja, ajusta un poco."
    : "Subiste esta semana. Puede ser agua o glucógeno: mira el promedio de la próxima.";
  return { last: body[lastI].kg, avg, weekly, advice };
}
