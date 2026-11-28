/** Stable key for an exercise name: case, accents and extra spaces don't matter. */
export function keyOf(name: string | null | undefined): string {
  return String(name || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ");
}
export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}
export function clone<T>(o: T): T {
  return JSON.parse(JSON.stringify(o)) as T;
}
export function jsonBytes(o: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(o)).length;
  } catch {
    return JSON.stringify(o).length;
  }
}
