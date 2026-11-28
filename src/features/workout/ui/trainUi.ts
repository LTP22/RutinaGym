/** Screen state of Entrenar (not persisted data): which day is shown, which cards are open. */
import { create } from "zustand";
import { clock } from "@/core/lib/dates";
import { getData } from "@/data/store";

interface TrainUi {
  /** Routine day index on screen. */
  current: number;
  /** Exercise id → open/closed chosen by the user (absent = automatic). */
  open: Record<string, boolean>;
  /** Exercise id → which day's "Última vez" tab is selected. */
  prevPick: Record<string, number>;
  /** "id:setIndex" just ticked, for the pop animation. */
  justSet: string | null;
}
function initialDay(): number {
  const p = getData().todayPick;
  return p && p.date === clock.today() && getData().days[p.idx] ? p.idx : clock.todayIndex();
}
export const useTrainUi = create<TrainUi>(() => ({ current: initialDay(), open: {}, prevPick: {}, justSet: null }));
export const setCurrentDay = (i: number) => useTrainUi.setState({ current: i });
export const syncCurrentWithPick = () => useTrainUi.setState({ current: initialDay() });

/** Keep a card at the same place on screen across the next re-render. */
let anchor: { id: string; top: number } | null = null;
export function keepInPlace(id: string) {
  const el = document.getElementById("card-" + id);
  anchor = el ? { id, top: el.getBoundingClientRect().top } : null;
}
export function restoreAnchor() {
  if (!anchor) return;
  const el = document.getElementById("card-" + anchor.id);
  if (el) window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - anchor.top);
  anchor = null;
}
