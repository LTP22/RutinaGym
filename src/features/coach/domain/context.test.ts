import { describe, expect, it } from "vitest";
import { clock } from "@/core/lib/dates";
import { sampleData } from "@/test/fixtures";
import { coachContext } from "./context";

describe("coach context", () => {
  it("states today's work and separates calendar date from routine day", () => {
    clock.pin(new Date(2026, 10, 21, 12)); // Saturday 21
    const d = sampleData();
    d.history["press banca"].push({ date: "2026-11-21", name: "Press banca", day: "Lunes", group: "Pecho", kg: 62.5, sets: [[62.5, 9]] });
    const ctx = coachContext(d, 0);
    if (process.env.SHOW) console.log(ctx);
    expect(ctx).toContain("HOY es 2026-11-21 (sábado)");
    expect(ctx).toContain("== LO QUE HIZO HOY (2026-11-21 (sábado)) ==\n  Press banca [rutina del Lunes]: 62.5kg×9");
    expect(ctx).toContain("Rutina del Martes — hecha el 2026-11-17 (martes):");
    expect(ctx).toContain("2026-11-19 (jueves) · rutina del Jueves: 55kg×10, 55kg×10, 55kg×9");
  });
});
