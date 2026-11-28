import { afterEach } from "vitest";
import { clock } from "@/core/lib/dates";
afterEach(() => {
  clock.pin(null);
  localStorage.clear();
});
