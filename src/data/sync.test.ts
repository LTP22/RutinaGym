import { describe, expect, it, vi } from "vitest";
import { clock } from "@/core/lib/dates";
import { sampleData } from "@/test/fixtures";
import { mainBody, monthBodies, parseRows, type CloudRow } from "./cloudRows";
import { localCache } from "./localCache";
import { getData, replaceData } from "./store";
import { syncEngine } from "./syncEngine";

function rowsFor(d = sampleData(), ts = "2026-11-20T10:00:00Z"): CloudRow[] {
  const rows: CloudRow[] = [{ key: "rutina", data: mainBody(d), updated_at: ts }];
  for (const [m, b] of Object.entries(monthBodies(d.history))) rows.push({ key: "hist:" + m, data: b, updated_at: ts });
  return rows;
}

describe("cloud rows", () => {
  it("round-trips the data split by month", () => {
    const d = sampleData();
    const p = parseRows(rowsFor(d));
    expect(p.history).toEqual(d.history);
    expect(p.main!.days).toEqual(d.days);
    expect(Object.keys(p.months)).toEqual(["2026-11"]);
  });
});

describe("sync engine safety", () => {
  it("applies newer cloud data", () => {
    clock.pin(new Date(2026, 10, 23));
    replaceData(sampleData(), { local: false });
    const cloud = sampleData();
    cloud.rest = 120;
    syncEngine.applyRows(rowsFor(cloud, "2026-11-23T09:00:00Z"));
    expect(getData().rest).toBe(120);
    expect(localCache.remoteTs()).toBe("2026-11-23T09:00:00Z");
  });

  it("never overwrites sessions this device has not uploaded yet", () => {
    clock.pin(new Date(2026, 10, 23));
    const mine = sampleData();
    mine.history["press banca"].push({ date: "2026-11-23", name: "Press banca", day: "Lunes", group: "Pecho", kg: 65, sets: [[65, 8]] });
    replaceData(mine, { local: false });
    localCache.setUnsynced(true);
    const cloud = sampleData();
    cloud.history["curl"] = [{ date: "2026-11-21", name: "Curl", day: "Viernes", group: "Bíceps", kg: 12, sets: [[12, 12]] }];
    syncEngine.applyRows(rowsFor(cloud, "2026-11-23T09:00:00Z"));
    const h = getData().history;
    expect(h["press banca"].some((s) => s.date === "2026-11-23")).toBe(true); // kept
    expect(h["curl"]).toHaveLength(1); // cloud-only session added
  });

  it("ignores cloud data it already applied", () => {
    clock.pin(new Date(2026, 10, 23));
    replaceData(sampleData(), { local: false });
    localCache.setRemoteTs("2026-11-23T09:00:00Z");
    const spy = vi.spyOn(localCache, "save");
    const cloud = sampleData();
    cloud.rest = 180;
    syncEngine.applyRows(rowsFor(cloud, "2026-11-22T09:00:00Z"));
    expect(getData().rest).toBe(90);
    expect(spy).not.toHaveBeenCalled();
  });
});
