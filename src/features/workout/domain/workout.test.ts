import { describe, expect, it } from "vitest";
import { clock } from "@/core/lib/dates";
import { sampleData } from "@/test/fixtures";
import { changeVariant, quickAdd, reorderActive, saveExercise, swapExercise, toggleSet } from "./commands";
import { isDone, logFor, performed } from "./log";
import { activeOf, findExercise, lastSession } from "./queries";
import { repairData } from "./repair";
import { weekInfo } from "./week";

const MON = new Date(2026, 10, 23, 10); // Monday 23 Nov 2026

describe("today's log", () => {
  it("prefills sets from the last session of the same routine day", () => {
    clock.pin(MON);
    const d = sampleData();
    const bench = findExercise(d, "bench")!;
    const log = logFor(d, bench);
    expect(log.sets.map((s) => [s.kg, s.reps])).toEqual([[62.5, 10], [62.5, 8], [60, 8]]);
    expect(lastSession(d, "Press banca", "Jueves")!.date).toBe("2026-11-19");
  });

  it("records a ticked set in the history and refuses empty kg", () => {
    clock.pin(MON);
    const d = sampleData();
    expect(toggleSet(d, "bench", 0, "", "10", 0)).toEqual({ kind: "missing", field: "kg" });
    const r = toggleSet(d, "bench", 0, "65", "8", 0);
    expect(r).toMatchObject({ kind: "marked", pr: 65 });
    const today = d.history["press banca"].at(-1)!;
    expect(today).toMatchObject({ date: "2026-11-23", day: "Lunes", kg: 65, sets: [[65, 8]] });
    toggleSet(d, "bench", 0, "65", "8", 0); // untick
    expect(d.history["press banca"].some((s) => s.date === "2026-11-23")).toBe(false);
  });

  it("completing an exercise points to the next unfinished one", () => {
    clock.pin(MON);
    const d = sampleData();
    toggleSet(d, "bench", 0, "60", "10", 0);
    toggleSet(d, "bench", 1, "60", "10", 0);
    const r = toggleSet(d, "bench", 2, "60", "10", 0);
    expect(r).toMatchObject({ kind: "marked", completed: true, nextId: "fly" });
    expect(isDone(findExercise(d, "bench")!)).toBe(true);
  });

  it("training another day's routine picks it for today", () => {
    clock.pin(MON);
    const d = sampleData();
    toggleSet(d, "lat", 0, "59", "12", 1);
    expect(d.todayPick).toEqual({ date: "2026-11-23", idx: 1 });
    expect(d.history["jalon al pecho"].at(-1)).toMatchObject({ date: "2026-11-23", day: "Martes" });
  });

  it("a swap saves under the exercise actually done", () => {
    clock.pin(MON);
    const d = sampleData();
    swapExercise(d, "fly", "Aperturas con mancuerna");
    expect(performed(findExercise(d, "fly")!)).toBe("Aperturas con mancuerna");
    toggleSet(d, "fly", 0, "14", "12", 0);
    expect(d.history["aperturas con mancuerna"][0]).toMatchObject({ instead: "Pec fly", day: "Lunes" });
  });

  it("variants keep their own history and move ticked sets", () => {
    clock.pin(MON);
    const d = sampleData();
    saveExercise(d, "tri", 0, { name: "Tríceps en polea", group: "Tríceps", sets: "3", reps: "12", kg: "", notes: "", variants: "cuerda, barra", on: true, dayIdx: 0 });
    logFor(d, findExercise(d, "tri")!); // the card opens today's log, which picks the default variant
    expect(performed(findExercise(d, "tri")!)).toBe("Tríceps en polea (cuerda)");
    toggleSet(d, "tri", 0, "20", "12", 0);
    changeVariant(d, "tri", "barra");
    expect(d.history["triceps en polea (cuerda)"]).toBeUndefined();
    expect(d.history["triceps en polea (barra)"][0]).toMatchObject({ of: "Tríceps en polea", sets: [[20, 12]] });
  });
});

describe("routine editing", () => {
  it("quick add only today, next to its muscle group", () => {
    clock.pin(MON);
    const d = sampleData();
    const id = quickAdd(d, 0, { name: "Press Pallof", group: "Abs", sets: "3", reps: "10", where: "today" });
    expect(findExercise(d, id)).toMatchObject({ extraDate: "2026-11-23", group: "Abs" });
    clock.pin(new Date(2026, 10, 24));
    expect(activeOf(d.days[0]).some((e) => e.id === id)).toBe(false);
  });

  it("reorders active exercises and keeps hidden ones", () => {
    clock.pin(MON);
    const d = sampleData();
    d.days[0].ex[1].off = true;
    reorderActive(d, 0, 0, 1);
    expect(d.days[0].ex.map((e) => e.id)).toEqual(["tri", "bench", "fly"]);
  });
});

describe("week", () => {
  it("a day counts as done with sets in more than half of its exercises, past days are pending", () => {
    clock.pin(new Date(2026, 10, 19, 20)); // Thursday 19
    const d = sampleData();
    const wk = weekInfo(d);
    expect(wk.did["Lunes"]).toBeUndefined(); // only 1 of 3 Monday exercises
    expect(wk.did["Martes"]).toBe(true);
    expect(wk.did["Jueves"]).toBeUndefined();
    expect(wk.pending).toEqual([0]);
  });
});

describe("repair", () => {
  it("fills a missing routine day when the exercise is in exactly one day", () => {
    const d = sampleData();
    d.history["dominadas en maquina asistida"][0].day = "";
    expect(repairData(d)).toBe(true);
    expect(d.history["dominadas en maquina asistida"][0].day).toBe("Martes");
  });
});

describe("starter routine for new accounts", () => {
  it("is 3 × 12 everywhere with no notes", async () => {
    const { starterRoutine } = await import("./template");
    const all = starterRoutine().flatMap((d) => d.ex);
    expect(all.length).toBeGreaterThan(20);
    expect(all.every((e) => e.sets === 3 && e.reps === "12" && e.notes === "")).toBe(true);
  });
});
