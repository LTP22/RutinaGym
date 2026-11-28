import type { DateKey } from "@/core/lib/dates";

/** One set being filled in today's card. kg/reps stay null until typed. */
export interface SetLog {
  kg: number | null;
  reps: number | null;
  done: boolean;
}

/** Today's work on a routine exercise. Reset automatically when the date changes. */
export interface ExerciseLog {
  date: DateKey;
  /** Name of the exercise done instead of this one ("Hice otro"), or null. */
  sub: string | null;
  /** Chosen variant (machine, cable…), or null. */
  variant: string | null;
  sets: SetLog[];
}

export interface Exercise {
  id: string;
  name: string;
  group: string;
  sets: number | string;
  /** Target reps as typed by the user: "12", "8-10", "10 c/lado". */
  reps: string;
  /** Working weight (updated from the last session). */
  kg: number | null;
  notes: string;
  /** Kept in the routine but hidden from training. */
  off?: boolean;
  variants?: string[];
  lastVariant?: string | null;
  /** Added "only for today": disappears from the list after this date. */
  extraDate?: DateKey;
  log?: ExerciseLog;
}

export interface RoutineDay {
  id: string;
  name: string;
  ex: Exercise[];
}

/** [kg, reps] */
export type SetTuple = [number, number];

/** One exercise performed on one date. */
export interface HistoryEntry {
  date: DateKey;
  name: string;
  /** Heaviest set of the session. */
  kg: number;
  sets: SetTuple[];
  /** Routine day it belonged to ("Lunes"…), "" if none. */
  day: string;
  group: string;
  /** Routine exercise this replaced (swap). */
  instead?: string;
  /** Routine exercise this is a variant of. */
  of?: string;
}

/** keyOf(exercise name) → sessions sorted by date. */
export type History = Record<string, HistoryEntry[]>;
