import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against the production build, offline (no cloud), on a phone-sized screen.
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { ...devices["Pixel 7"], baseURL: "http://localhost:4173", colorScheme: "dark", launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {} },
  webServer: {
    command: "npm run build:offline && npx vite preview --port 4173 --strictPort --outDir dist-offline",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
