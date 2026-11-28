/**
 * Device storage. Keys are shared with v1 of the app, so existing users keep their data:
 *  - rutina-gym-v1      full AppData (routine + history)
 *  - rutina-unsynced    "1" while this device has changes the cloud has not confirmed
 *  - rutina-remote-ts   newest cloud updated_at already applied here
 */
import type { AppData } from "./schema";

export const LS_KEY = "rutina-gym-v1";
const UNSYNCED_KEY = "rutina-unsynced";
const REMOTE_TS_KEY = "rutina-remote-ts";

export const localCache = {
  load(): unknown {
    try {
      const c = localStorage.getItem(LS_KEY);
      return c ? JSON.parse(c) : null;
    } catch {
      return null;
    }
  },
  save(data: AppData) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
  },
  isUnsynced(): boolean {
    try { return localStorage.getItem(UNSYNCED_KEY) === "1"; } catch { return false; }
  },
  setUnsynced(on: boolean) {
    try { if (on) localStorage.setItem(UNSYNCED_KEY, "1"); else localStorage.removeItem(UNSYNCED_KEY); } catch { /* ignore */ }
  },
  remoteTs(): string {
    try { return localStorage.getItem(REMOTE_TS_KEY) || ""; } catch { return ""; }
  },
  setRemoteTs(ts: string) {
    try { if (ts && ts > localCache.remoteTs()) localStorage.setItem(REMOTE_TS_KEY, ts); } catch { /* ignore */ }
  },
};
