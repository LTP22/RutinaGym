import { describe, expect, it } from "vitest";
import { clock } from "@/core/lib/dates";
import { sampleData } from "@/test/fixtures";
import { changeText, compareSessions, fatigueInsights, suggestion, summaryLines } from "./analytics";

describe("progress analytics", () => {
  it("compares each exercise with the previous session of the same routine day", () => {
    clock.pin(new Date(2026, 10, 23));
    const lines = summaryLines(sampleData());
    const mon = lines.find((l) => l.k === "press banca" && l.day === "Lunes")!;
    expect(mon.c.dir).toBe(1);
    expect(changeText(mon.c)).toMatch(/^Mejoró \d+%$/);
  });

  it("assisted machines: less help is progress", () => {
    const d = sampleData();
    const [a, b] = d.history["dominadas en maquina asistida"];
    expect(compareSessions(a, b, true)).toMatchObject({ dir: 1, pct: 20 });
  });

  it("detects a weaker day caused by fatigue", () => {
    const f = fatigueInsights(sampleData());
    expect(f[0]).toMatchObject({ k: "press banca", strong: "Lunes", weak: "Jueves" });
  });

  it("suggests a weight for the next session", () => {
    const d = sampleData();
    const mon = d.history["press banca"].filter((s) => s.day === "Lunes");
    expect(suggestion(d, mon).title).toBe("Repite 62,5 kg, suma 1 rep");
  });
});
