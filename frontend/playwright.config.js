import { defineConfig, devices } from "@playwright/test";

const authFile = "e2e/.auth/user.json";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:8080",
    locale: "de-CH",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      // Öffnet einen sichtbaren Browser für den manuellen MiData-Login
      // und speichert den Token für die übrigen Tests.
      name: "setup",
      testMatch: /auth\.setup\.js/,
      timeout: 5 * 60 * 1000,
      use: { headless: false },
    },
    {
      name: "public",
      testMatch: /public\/.*\.spec\.js/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "dashboard",
      testMatch: /dashboard\/.*\.spec\.js/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], storageState: authFile },
    },
    {
      // Ändert globale Einstellungen (Farben, Alert-Banner, Regionsmodus …)
      // und läuft deshalb erst nach den anderen Projekten.
      // Einzeln ausführen: npx playwright test --project=settings --no-deps
      // (vorher einmal das setup-Projekt für den Login laufen lassen).
      name: "settings",
      testMatch: /settings\/.*\.spec\.js/,
      fullyParallel: false,
      dependencies: ["setup", "public", "dashboard"],
      use: { ...devices["Desktop Chrome"], storageState: authFile },
    },
  ],
});
