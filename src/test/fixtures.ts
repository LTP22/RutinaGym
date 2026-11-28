/** Synthetic data for tests (never real user data: this repository is public). */
import { normalize } from "@/data/normalize";
import type { AppData } from "@/data/schema";
import type { HistoryEntry } from "@/features/workout/domain/types";

const e = (id: string, name: string, group: string, reps = "12", kg: number | null = null) => ({ id, name, group, sets: 3, reps, kg, notes: "" });
const s = (date: string, name: string, day: string, group: string, sets: [number, number][]): HistoryEntry => ({ date, name, day, group, sets, kg: Math.max(...sets.map((x) => x[0])) });

export function sampleData(): AppData {
  return normalize({
    version: 3,
    rest: 90,
    started: "2026-11-02",
    days: [
      { id: "lun", name: "Lunes", ex: [e("bench", "Press banca", "Pecho", "8-10", 60), e("fly", "Pec fly", "Pecho"), e("tri", "Tríceps en polea", "Tríceps")] },
      { id: "mar", name: "Martes", ex: [e("lat", "Jalón al pecho", "Espalda"), e("assist", "Dominadas en máquina asistida", "Espalda", "8-10", 20)] },
      { id: "mie", name: "Miércoles", ex: [] },
      { id: "jue", name: "Jueves", ex: [e("bench2", "Press banca", "Pecho", "8-10", 60), e("lat2", "Jalón al pecho", "Espalda")] },
      { id: "vie", name: "Viernes", ex: [e("tri2", "Tríceps en polea", "Tríceps")] },
      { id: "sab", name: "Sábado", ex: [] },
      { id: "dom", name: "Domingo", ex: [] },
    ],
    history: {
      "press banca": [
        s("2026-11-09", "Press banca", "Lunes", "Pecho", [[60, 10], [60, 9], [60, 8]]),
        s("2026-11-12", "Press banca", "Jueves", "Pecho", [[55, 10], [55, 9], [55, 8]]),
        s("2026-11-16", "Press banca", "Lunes", "Pecho", [[62.5, 10], [62.5, 8], [60, 8]]),
        s("2026-11-19", "Press banca", "Jueves", "Pecho", [[55, 10], [55, 10], [55, 9]]),
      ],
      "jalon al pecho": [
        s("2026-11-10", "Jalón al pecho", "Martes", "Espalda", [[55, 12], [55, 11], [55, 10]]),
        s("2026-11-17", "Jalón al pecho", "Martes", "Espalda", [[59, 12], [59, 10], [59, 9]]),
      ],
      "dominadas en maquina asistida": [
        s("2026-11-10", "Dominadas en máquina asistida", "Martes", "Espalda", [[25, 10], [25, 10], [25, 9]]),
        s("2026-11-17", "Dominadas en máquina asistida", "Martes", "Espalda", [[20, 10], [20, 9], [20, 8]]),
      ],
    },
    body: [{ d: "2026-11-14", kg: 77.5 }],
  });
}
