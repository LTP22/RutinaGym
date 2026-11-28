import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { clock } from "@/core/lib/dates";
import { sampleData } from "@/test/fixtures";
import { mainBody, monthBodies } from "./cloudRows";
import { localCache } from "./localCache";
import { commit, replaceData } from "./store";
import { syncEngine } from "./syncEngine";

/** In-memory stand-in for the user_data table. */
function fakeCloud(initial: Record<string, unknown> = {}) {
  const rows = new Map<string, { data: unknown; updated_at: string }>(Object.entries(initial).map(([k, d]) => [k, { data: d, updated_at: "2026-11-01T00:00:00Z" }]));
  const ops: string[] = [];
  const table = {
    select: async () => ({ data: [...rows].map(([key, r]) => ({ key, ...r })), error: null }),
    upsert: async (r: { key: string; data: unknown; updated_at: string }) => { ops.push("upsert " + r.key); rows.set(r.key, { data: r.data, updated_at: r.updated_at }); return { error: null }; },
    delete: () => ({ eq: () => ({ eq: async (_c: string, key: string) => { ops.push("delete " + key); rows.delete(key); return { error: null }; } }) }),
  };
  return { client: { from: () => table } as unknown as SupabaseClient, rows, ops };
}
const flushed = () => new Promise((r) => setTimeout(r, 700)).then(() => syncEngine.flushIfPending()).then(() => new Promise((r) => setTimeout(r, 20)));

describe("upload to the cloud", () => {
  it("first sign-in on an empty account uploads the routine and every history month", async () => {
    clock.pin(new Date(2026, 10, 23));
    syncEngine.start({ isBusy: () => false });
    replaceData(sampleData(), { local: false });
    const { client, rows } = fakeCloud();
    await syncEngine.connect(client, "u1");
    await flushed();
    expect([...rows.keys()].sort()).toEqual(["hist:2026-11", "rutina"]);
    expect(rows.get("rutina")!.data).toEqual(mainBody(sampleData()));
    expect(rows.get("hist:2026-11")!.data).toEqual(monthBodies(sampleData().history)["2026-11"]);
    expect(localCache.isUnsynced()).toBe(false);
    syncEngine.disconnect();
  });

  it("uploads only the months that changed, and deletes emptied months", async () => {
    clock.pin(new Date(2026, 10, 23));
    syncEngine.start({ isBusy: () => false });
    const d = sampleData();
    d.history["viejo"] = [{ date: "2026-10-05", name: "Viejo", day: "Lunes", group: "Pecho", kg: 10, sets: [[10, 10]] }];
    replaceData(d, { local: false });
    const months = monthBodies(d.history);
    const { client, ops } = fakeCloud({ rutina: mainBody(d), "hist:2026-10": months["2026-10"], "hist:2026-11": months["2026-11"] });
    localCache.setRemoteTs("2026-11-01T00:00:00Z");
    await syncEngine.connect(client, "u1");
    commit((x) => { x.rest = 120; });
    await flushed();
    expect(ops).toEqual(["upsert rutina"]);
    ops.length = 0;
    commit((x) => { delete x.history["viejo"]; });
    await flushed();
    expect(ops).toEqual(["upsert rutina", "delete hist:2026-10"]);
    syncEngine.disconnect();
  });

  it("keeps the unsynced mark if the upload fails", async () => {
    clock.pin(new Date(2026, 10, 23));
    syncEngine.start({ isBusy: () => false });
    replaceData(sampleData(), { local: false });
    const { client } = fakeCloud({ rutina: mainBody(sampleData()) });
    await syncEngine.connect(client, "u1");
    const table = client.from("user_data") as unknown as { upsert: unknown };
    table.upsert = vi.fn(async () => ({ error: { message: "offline" } }));
    commit((x) => { x.rest = 60; });
    await flushed();
    await new Promise((r) => setTimeout(r, 1700));
    expect(localCache.isUnsynced()).toBe(true);
    syncEngine.disconnect();
  });
});
