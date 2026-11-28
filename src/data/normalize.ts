import { clock } from "@/core/lib/dates";
import { uid } from "@/core/lib/text";
import { DEFAULT_ALERT } from "@/features/timer/domain/types";
import { starterRoutine } from "@/features/workout/domain/template";
import { SCHEMA_VERSION, type AppData } from "./schema";

/**
 * Accepts anything read from storage or the cloud (possibly older or partial) and returns a valid
 * AppData. Never drops user data: unknown fields are kept, missing ones get defaults.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalize(input: any): AppData {
  const s = input && Array.isArray(input.days) ? input : { version: SCHEMA_VERSION, rest: 90, history: {}, body: [], days: starterRoutine() };
  if (!s.history || typeof s.history !== "object") s.history = {};
  if (!s.rest) s.rest = 90;
  if (!Array.isArray(s.body)) s.body = [];
  if (!s.skipped || typeof s.skipped !== "object") s.skipped = {};
  if (s.todayPick === undefined) s.todayPick = null;
  if (typeof s.aiAbout !== "string") s.aiAbout = "";
  if (!s.version) s.version = SCHEMA_VERSION;
  if (!s.started) {
    let first: string | null = null;
    for (const k of Object.keys(s.history)) for (const x of s.history[k] || []) if (!first || x.date < first) first = x.date;
    s.started = first || clock.today();
  }
  const a = s.alert || {};
  s.alert = {
    sound: a.sound !== false,
    volume: typeof a.volume === "number" ? a.volume : DEFAULT_ALERT.volume,
    tone: a.tone || DEFAULT_ALERT.tone,
    warn10: !!a.warn10,
    vibrate: a.vibrate !== false,
    keepAwake: a.keepAwake !== false,
  };
  const today = clock.today();
  for (const d of s.days) {
    d.ex = (d.ex || []).filter((e: { extraDate?: string }) => !e.extraDate || e.extraDate >= today); // "only today" extras leave the next day
    for (const e of d.ex) {
      if (!e.id) e.id = uid();
      delete e.done;
    }
  }
  return s as AppData;
}
