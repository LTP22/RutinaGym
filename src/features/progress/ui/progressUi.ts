/** Screen state of Progreso. */
import { create } from "zustand";
import { goTo, onTabEnter, onTabReselect } from "@/app/navigation";

export type Metric = "kg" | "e1rm" | "vol";
interface ProgressUi {
  /** Exercise key whose detail is open, or null for the overview. */
  sel: string | null;
  /** Routine day filter inside the detail ("all" or a day name). */
  day: string;
  metric: Metric;
  query: string;
  fDay: string;
  fGroup: string;
  /** Full summary screen open. */
  summary: boolean;
}
export const useProgressUi = create<ProgressUi>(() => ({ sel: null, day: "all", metric: "kg", query: "", fDay: "all", fGroup: "all", summary: false }));
export const setProgressUi = (p: Partial<ProgressUi>) => useProgressUi.setState(p);

/** Open the progress of one exercise (from Entrenar or Calendario). */
export function openExerciseProgress(key: string, day: string) {
  goTo("prog");
  useProgressUi.setState({ sel: key, day: day || "all", summary: false });
}
onTabEnter("prog", () => useProgressUi.setState({ summary: false }));
onTabReselect("prog", () => useProgressUi.setState({ sel: null, query: "" }));
