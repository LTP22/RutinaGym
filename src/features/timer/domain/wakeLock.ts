/**
 * Screen Wake Lock: keeps the screen on while a rest is running. When the phone locks, the system
 * freezes web apps and the alarm cannot sound, so this is what makes the alarm reliable.
 * Supported on Android Chrome and iOS 16.4+ (also in the installed app on recent iOS).
 */
type Sentinel = { release(): Promise<void>; addEventListener(t: string, f: () => void): void } | null;
let sentinel: Sentinel = null;
let wanted = false;

async function acquire() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wl = (navigator as any).wakeLock;
  if (!wl || sentinel || document.hidden) return;
  try {
    sentinel = await wl.request("screen");
    sentinel!.addEventListener("release", () => { sentinel = null; });
  } catch { /* denied or not supported */ }
}
export function keepScreenOn(on: boolean) {
  wanted = on;
  if (on) void acquire();
  else if (sentinel) { void sentinel.release(); sentinel = null; }
}
export const wakeLockSupported = () => typeof navigator !== "undefined" && "wakeLock" in navigator;
// the system drops the lock when the app goes to the background: take it again on return
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (!document.hidden && wanted) void acquire(); });
