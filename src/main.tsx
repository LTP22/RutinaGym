import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/styles/global.css";
import { App } from "@/app/App";
import { isBusy } from "@/app/busy";
import { clock } from "@/core/lib/dates";
import { syncEngine } from "@/data/syncEngine";
import { initAccount } from "@/features/account";
import { syncCurrentWithPick } from "@/features/workout/ui/trainUi";

syncEngine.start({ isBusy, onRemoteApplied: syncCurrentWithPick });
void initAccount();

// a new day while the app stayed open in the background: reload so "today" is right everywhere
const startDay = clock.today();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && clock.today() !== startDay) { syncEngine.flushIfPending(); setTimeout(() => location.reload(), 300); }
});
// iOS: no pinch zoom inside the app
document.addEventListener("gesturestart", (ev) => ev.preventDefault(), { passive: false } as AddEventListenerOptions);

if ("serviceWorker" in navigator && import.meta.env.PROD) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
