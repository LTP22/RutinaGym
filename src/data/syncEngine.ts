/**
 * Keeps this device and the cloud in step without ever losing a set:
 *  - local changes are saved on the device at once and uploaded after 600 ms of quiet
 *    (and immediately when the app goes to the background);
 *  - until the cloud confirms, the device is marked "unsynced", so if the app closes first the next
 *    start uploads the device copy (merging any sessions only the cloud has) instead of overwriting it;
 *  - cloud data is applied only when it is newer than what this device already applied, and never
 *    while the user is typing, dragging or has a panel open.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { clock } from "@/core/lib/dates";
import { hasCloud } from "@/config";
import { repairData } from "@/features/workout/domain/repair";
import { histCount, mainBody, mergeHistory, monthBodies, parseRows, type CloudRow } from "./cloudRows";
import { localCache } from "./localCache";
import { normalize } from "./normalize";
import { commit, getData, onLocalChange, replaceData } from "./store";
import { setSyncStatus } from "./syncStatus";

export interface SyncHooks {
  /** True while applying cloud data would disturb the user (typing, dragging, a panel open). */
  isBusy(): boolean;
  /** After cloud data replaced the local copy. */
  onRemoteApplied?(): void;
}

class SyncEngine {
  private client: SupabaseClient | null = null;
  private userId: string | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private writing: Promise<unknown> = Promise.resolve();
  private dirty = false;
  private seq = 0;
  private lastInteraction = 0;
  private cloudOk = false;
  /** month → JSON the cloud is known to hold. */
  private cloudMonths: Record<string, string> = {};
  private hooks: SyncHooks = { isBusy: () => false };
  private started = false;

  start(hooks: SyncHooks) {
    this.hooks = hooks;
    if (this.started) return;
    this.started = true;
    onLocalChange(() => this.persist());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.flushIfPending();
      else if (this.userId && !this.dirty) this.pull();
    });
    window.addEventListener("pagehide", () => this.flushIfPending());
    window.addEventListener("online", () => { if (this.userId) { this.cloudMonths = {}; this.persist(); } });
  }

  /** Signed in: start syncing this user's rows. */
  connect(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
    setSyncStatus("saving", "Sincronizando…");
    this.lastInteraction = 0;
    return this.pull();
  }
  disconnect() {
    this.client = null;
    this.userId = null;
    this.cloudOk = false;
    this.cloudMonths = {};
    setSyncStatus("warn", "Sin cuenta");
  }
  /** Running without an account (only on this device). */
  localOnly() {
    setSyncStatus("warn", "Solo este equipo");
    if (!hasCloud()) commit((d) => void repairData(d)); // commit only saves when something changed
  }

  private persist() {
    this.dirty = true;
    this.lastInteraction = Date.now();
    if (!this.userId) {
      if (hasCloud()) localCache.setUnsynced(true);
      setSyncStatus(this.cloudOk ? "ok" : "warn", this.cloudOk ? "Guardado" : "En este equipo");
      this.dirty = false;
      return;
    }
    localCache.setUnsynced(true);
    setSyncStatus("saving", "Guardando…");
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 600);
  }
  flushIfPending() {
    if (this.saveTimer) this.flush();
  }
  private flush() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    const client = this.client, uid = this.userId;
    if (!client || !uid) return Promise.resolve();
    const seq = ++this.seq;
    const data = getData();
    const main = mainBody(data);
    const months = monthBodies(data.history);
    const changed = Object.keys(months).filter((m) => JSON.stringify(months[m]) !== this.cloudMonths[m]);
    const removed = Object.keys(this.cloudMonths).filter((m) => !months[m]);
    const stamp = () => { const ts = new Date().toISOString(); localCache.setRemoteTs(ts); return ts; };
    const run = async () => {
      const ok = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };
      const retry = async (fn: () => PromiseLike<{ error: { message: string } | null }>) => {
        try { ok(await fn()); } catch { await new Promise((r) => setTimeout(r, 800 + Math.random() * 800)); ok(await fn()); }
      };
      await retry(() => client.from("user_data").upsert({ user_id: uid, key: "rutina", data: main, updated_at: stamp() }));
      for (const m of changed) {
        await retry(() => client.from("user_data").upsert({ user_id: uid, key: "hist:" + m, data: months[m], updated_at: stamp() }));
        this.cloudMonths[m] = JSON.stringify(months[m]);
      }
      for (const m of removed) {
        await retry(() => client.from("user_data").delete().eq("user_id", uid).eq("key", "hist:" + m));
        delete this.cloudMonths[m];
      }
    };
    this.writing = this.writing.then(run).then(
      () => {
        this.cloudOk = true;
        if (seq === this.seq && !this.saveTimer) { this.dirty = false; localCache.setUnsynced(false); setSyncStatus("ok", "Guardado"); }
      },
      () => {
        if (seq === this.seq) this.dirty = false;
        setSyncStatus("warn", "Sin guardar en la nube");
      },
    );
    return this.writing;
  }

  /** Download this user's rows and apply them if they are newer. */
  async pull(): Promise<void> {
    const client = this.client;
    if (!client || !this.userId) return;
    if (Date.now() - this.lastInteraction < 4000 || this.hooks.isBusy()) { setTimeout(() => this.pull(), 4000); return; }
    const res = await client.from("user_data").select("key,data,updated_at");
    if (res.error) { setSyncStatus("warn", "Sin conexión"); return; }
    this.cloudOk = true;
    this.applyRows((res.data || []) as CloudRow[]);
    if (!this.dirty && !this.saveTimer) setSyncStatus("ok", "Sincronizado");
  }

  applyRows(rows: CloudRow[]) {
    if (this.dirty || this.saveTimer) return;
    const today = clock.today();
    const { main, history, months, newest } = parseRows(rows);
    this.cloudMonths = months;
    const local = getData();
    if (!main) { this.cloudMonths = {}; this.persist(); return; } // first time on this account: upload what this device has
    const localNewer = localCache.isUnsynced() && !(histCount(local.history) === 0 && histCount(history) > 0);
    if (localNewer) {
      // this device has changes the cloud never got: keep them, add anything only the cloud has
      commit((d) => { mergeHistory(d.history, history, false); repairData(d); });
      this.persist();
      return;
    }
    if (newest && newest <= localCache.remoteTs() && !localCache.isUnsynced()) return; // nothing new
    const next = normalize({ ...local, ...main, history, todayPick: main.todayPick && main.todayPick.date === today ? main.todayPick : local.todayPick && local.todayPick.date === today ? local.todayPick : null, started: main.started && (!local.started || main.started < local.started) ? main.started : local.started });
    localCache.setRemoteTs(newest);
    localCache.setUnsynced(false);
    replaceData(next, { local: false });
    this.hooks.onRemoteApplied?.();
    commit((d) => void repairData(d)); // no-op unless an old-version leftover needed fixing
  }
}

export const syncEngine = new SyncEngine();
