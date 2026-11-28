/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, URL } from "node:url";

/** Gives the service worker a new cache name on every build, so phones pick up new versions. */
function stampServiceWorker(): Plugin {
  let outDir = "dist";
  return {
    name: "stamp-sw",
    apply: "build",
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const p = resolve(outDir, "sw.js");
      writeFileSync(p, readFileSync(p, "utf8").replace("__BUILD__", Date.now().toString(36)));
    },
  };
}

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
