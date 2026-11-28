import type { DateKey } from "@/core/lib/dates";
/** Body weight measurement. Short keys kept for compatibility with stored data. */
export interface BodyEntry {
  d: DateKey;
  kg: number;
}
