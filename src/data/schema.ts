/**
 * The user's persisted document. This shape is a contract: it is what lives in localStorage
 * ("rutina-gym-v1") and in Supabase (row "rutina" + one row per history month), so changing it
 * needs a migration in normalize.ts. New features add optional fields; they never rename old ones.
 */
import type { DateKey } from "@/core/lib/dates";
import type { BodyEntry } from "@/features/body/domain/types";
import type { AlertSettings } from "@/features/timer/domain/types";
import type { History, RoutineDay } from "@/features/workout/domain/types";

export interface TodayPick {
  date: DateKey;
  /** Index of the routine day being trained today instead of the calendar's. */
  idx: number;
}

export interface AppData {
  version: number;
  /** Rest between sets, seconds. */
  rest: number;
  alert: AlertSettings;
  days: RoutineDay[];
  history: History;
  body: BodyEntry[];
  /** Monday DateKey → routine day names skipped that week. */
  skipped: Record<DateKey, string[]>;
  todayPick: TodayPick | null;
  /** First day using the app (pending days before it are not shown). */
  started: DateKey;
  /** Free text about the user for the coach. */
  aiAbout: string;
}

export const SCHEMA_VERSION = 3;
