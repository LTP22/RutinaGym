import { clock } from "@/core/lib/dates";
import { keyOf } from "@/core/lib/text";
import type { AppData } from "@/data/schema";
import { daysWithExercise } from "./queries";

/**
 * Fixes left by old versions: sessions saved without their routine day, and a set saved in the
 * history but left unticked on today's card. Returns true when something changed.
 */
export function repairData(data: AppData, today = clock.today()): boolean {
  let changed = false;
  for (const h of Object.values(data.history))
    for (const s of h) {
      if (s.day) continue;
      const days = daysWithExercise(data, s.instead || s.of || s.name);
      if (days.length === 1) { s.day = days[0]; changed = true; }
    }
  for (const d of data.days)
    for (const e of d.ex) {
      if (!e.log || e.log.date !== today) continue;
      const name = e.log.sub || e.name;
      const entry = (data.history[keyOf(name)] || []).find((s) => s.date === today);
      if (!entry) continue;
      const doneN = e.log.sets.filter((s) => s.done).length;
      if (entry.sets.length <= doneN) continue;
      if (entry.sets.length > (parseInt(String(e.sets), 10) || 0)) e.sets = entry.sets.length;
      entry.sets.forEach((x, i) => {
        if (!e.log!.sets[i]) e.log!.sets[i] = { kg: null, reps: null, done: false };
        Object.assign(e.log!.sets[i], { kg: x[0], reps: x[1], done: true });
      });
      changed = true;
    }
  return changed;
}
