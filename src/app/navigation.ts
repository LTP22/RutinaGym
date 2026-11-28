import { create } from "zustand";

/** Which tab is showing. Feature ids are registered in features.tsx. */
export const useNav = create<{ tab: string }>(() => ({ tab: "train" }));
const reselectHandlers: Record<string, () => void> = {};
const enterHandlers: Record<string, () => void> = {};

/** Switch tab programmatically (e.g. "Progreso" button on an exercise). */
export function goTo(tab: string) {
  enterHandlers[tab]?.();
  useNav.setState({ tab });
  window.scrollTo(0, 0);
}
/** Tapping a tab in the bar: tapping the current one resets it to its start screen. */
export function tapTab(tab: string) {
  reselectHandlers[tab]?.();
  goTo(tab);
}
/** Features register what "reset to start" means for them. */
export function onTabReselect(tab: string, fn: () => void) {
  reselectHandlers[tab] = fn;
}
export function onTabEnter(tab: string, fn: () => void) {
  enterHandlers[tab] = fn;
}
