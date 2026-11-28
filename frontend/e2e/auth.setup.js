import { test as setup, expect } from "@playwright/test";
import fs from "node:fs";

const authFile = "e2e/.auth/user.json";
const backendURL = process.env.E2E_BACKEND_URL || "http://localhost:8000";

async function tokenIsValid(token) {
  const response = await fetch(`${backendURL}/api/user/info`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  return response.ok;
}

setup("Login via MiData", async ({ page }) => {
  // Vorhandenen Token wiederverwenden, solange er noch gültig ist.
  if (fs.existsSync(authFile)) {
    const state = JSON.parse(fs.readFileSync(authFile, "utf-8"));
    const token = state.origins
      ?.flatMap((origin) => origin.localStorage)
      .find((entry) => entry.name === "token")?.value;
    if (token && (await tokenIsValid(token))) {
      return;
    }
  }

  await page.goto("/login");
  console.log(
    "\n>>> Bitte im geöffneten Browser über MiData einloggen (max. 5 Minuten) ...\n",
  );

  // Nach dem OAuth-Callback leitet die App auf /dashboard weiter.
  await page.waitForURL(/\/dashboard/, { timeout: 5 * 60 * 1000 });
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("token")))
    .toBeTruthy();
  await expect(page.getByRole("heading", { level: 2 })).toBeVisible();

  await page.context().storageState({ path: authFile });
});
