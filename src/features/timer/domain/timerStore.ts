/** Rest timer state. Time is computed from endAt, so it stays right while the app is in the background. */
import { create } from "zustand";
import { getData } from "@/data/store";
import { alertDone, playTone } from "./audio";
import { keepScreenOn } from "./wakeLock";

interface TimerState { endAt: number; startedFor: number; finished: boolean; warned: boolean }
export const useTimer = create<TimerState>(() => ({ endAt: 0, startedFor: 0, finished: false, warned: false }));

let tick: ReturnType<typeof setInterval> | null = null;
let finTimer: ReturnType<typeof setTimeout> | null = null;

export function startRest(sec: number) {
  if (finTimer) clearTimeout(finTimer);
  useTimer.setState({ endAt: Date.now() + sec * 1000, startedFor: sec, finished: false, warned: sec <= 10 });
  if (tick) clearInterval(tick);
  tick = setInterval(update, 250);
  if (getData().alert.keepAwake) keepScreenOn(true);
}
export function adjustRest(deltaSec: number) {
  useTimer.setState((s) => ({ endAt: s.endAt + deltaSec * 1000, startedFor: Math.max(1, s.startedFor + deltaSec) }));
}
export function stopRest(done: boolean) {
  if (tick) clearInterval(tick);
  tick = null;
  useTimer.setState({ endAt: 0 });
  keepScreenOn(false);
  if (done) {
    useTimer.setState({ finished: true });
    alertDone(getData().alert);
    finTimer = setTimeout(() => useTimer.setState({ finished: false }), 6000);
  }
}
export function dismissFinished() {
  if (finTimer) clearTimeout(finTimer);
  useTimer.setState({ finished: false });
}
/** Called on a timer and when the app comes back to the foreground. */
export function update() {
  const s = useTimer.getState();
  if (!s.endAt) return;
  const left = (s.endAt - Date.now()) / 1000;
  if (left <= 0) { stopRest(true); return; }
  if (!s.warned && left <= 10) {
    useTimer.setState({ warned: true });
    const a = getData().alert;
    if (a.warn10 && a.sound) playTone(null, a.volume, true);
  }
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (!document.hidden) update(); });
