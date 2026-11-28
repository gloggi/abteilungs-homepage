import { test as base, expect } from "@playwright/test";
import { messages } from "../src/translations.js";

export const t = messages.de;

/**
 * Erweiterter Test, der automatisch fehlschlägt, wenn auf der Seite
 * ein unbehandelter JS-Fehler auftritt oder das Backend mit 5xx antwortet.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(`JS-Fehler: ${error.message}`));
    page.on("response", (response) => {
      if (!response.url().includes("/api/")) return;
      if (response.status() === 429) {
        errors.push(
          `API 429 (Rate-Limit): ${response.url()} – API_RATE_LIMIT in api/.env erhöhen`,
        );
      } else if (response.status() >= 500) {
        errors.push(`API ${response.status()}: ${response.url()}`);
      }
    });

    await use(page);

    expect(errors, "Fehler während des Tests").toEqual([]);
  },
});

export { expect };
