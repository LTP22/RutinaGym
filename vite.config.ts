/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";

/** Gives the service worker a new cache name on every build, so phones pick up new versions. */
function stampServiceWorker() {
  return {
    name: "stamp-sw",
    apply: "build" as const,
    closeBundle() {
      const p = "dist/sw.js";
      writeFileSync(p, readFileSync(p, "utf8").replace("__BUILD__", Date.now().toString(36)));
    },
  };
}

// The app is served from https://ltp22.github.io/RutinaGym/, so assets use relative paths.
export default defineConfig({
  base: "./",
  plugins: [react(), stampServiceWorker()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    target: "es2020",
    sourcemap: true,
    // vendors change rarely: separate files stay cached on the phone across app updates
    rollupOptions: { output: { manualChunks: { react: ["react", "react-dom"], supabase: ["@supabase/supabase-js"] } } },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test/setup.ts"],
  },
});
