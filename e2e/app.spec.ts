import { expect, test, type Page } from "@playwright/test";

/** Synthetic user data (this repository is public: never real data). */
const seed = {
  version: 3,
  rest: 90,
  started: "2026-01-05",
  days: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"].map((name, i) => ({
    id: "d" + i,
    name,
    ex: i === 0 ? [
      { id: "a", name: "Press banca", group: "Pecho", sets: 3, reps: "8-10", kg: 60, notes: "" },
      { id: "b", name: "Pec fly", group: "Pecho", sets: 3, reps: "12", kg: 30, notes: "" },
      { id: "c", name: "Tríceps en polea", group: "Tríceps", sets: 3, reps: "12", kg: 17, notes: "" },
    ] : [],
  })),
  history: {
    "press banca": [{ date: "2026-01-05", name: "Press banca", day: "Lunes", group: "Pecho", kg: 60, sets: [[60, 10], [60, 9], [60, 8]] }],
  },
  body: [],
};

async function open(page: Page) {
  await page.clock.setFixedTime(new Date(2026, 0, 12, 10)); // Monday 12 Jan 2026
  await page.addInitScript((s) => { if (!localStorage.getItem("rutina-gym-v1")) localStorage.setItem("rutina-gym-v1", s); }, JSON.stringify(seed));
  await page.goto("/");
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("rutina-gym-v1")!));

test("ticks a set prefilled from last time and saves it in the history", async ({ page }) => {
  await open(page);
  const card = page.locator(".card.open");
  await expect(card.locator("input[data-f=kg]").first()).toHaveValue("60");
  await card.locator(".set").first().locator(".ok").click();
  const data = await stored(page);
  expect(data.history["press banca"].at(-1)).toMatchObject({ date: "2026-01-12", day: "Lunes", sets: [[60, 10]] });
  await expect(page.locator(".rest-run")).toBeVisible();
});

test("keeps a decimal comma while typing", async ({ page }) => {
  await open(page);
  const kg = page.locator(".card.open input[data-f=kg]").first();
  await kg.click();
  await kg.pressSequentially("62,");
  await expect(kg).toHaveValue("62,");
});

test("adds an exercise only for today", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "+ Agregar ejercicio" }).click();
  await page.locator("#ad-name").fill("Press Pallof");
  await page.locator(".sheet.open").getByRole("button", { name: "Solo hoy" }).click();
  await page.locator(".sheet.open").getByRole("button", { name: "Agregar" }).click();
  await expect(page.locator(".tag.extra")).toHaveText("Solo hoy");
});

test("progress filters by muscle and opens the exercise detail", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Progreso" }).last().click();
  await page.getByRole("button", { name: "Press banca" }).first().click();
  await expect(page.locator(".view-title")).toHaveText("Press banca");
  await expect(page.locator(".next-t")).toBeVisible();
});

test("every tab renders without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page);
  for (const tab of ["Calendario", "Progreso", "Coach", "Ajustes", "Entrenar"]) await page.locator(".tabbar").getByRole("button", { name: tab }).click();
  expect(errors).toEqual([]);
});
