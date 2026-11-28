import { test, expect, t } from "../fixtures.js";

const d = t.dashboard;

test("Dashboard-Startseite begrüsst den User", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { level: 2, name: /^Hallo .+!$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: d.menuAndLinks }).first(),
  ).toBeVisible();
});

test("Sidebar navigiert zu den Unterseiten", async ({ page }) => {
  await page.goto("/dashboard");
  await page.locator('a[href="/dashboard/pages"]').first().click();
  await expect(page).toHaveURL(/\/dashboard\/pages$/);
  await expect(
    page.getByRole("heading", { level: 1, name: d.pages }),
  ).toBeVisible();
});

test("Menü lädt", async ({ page }) => {
  await page.goto("/dashboard/menu");
  await expect(
    page.getByRole("heading", { level: 1, name: d.menuStructure }),
  ).toBeVisible();
});

test("Medien laden", async ({ page }) => {
  await page.goto("/dashboard/media");
  await expect(
    page.getByRole("heading", { level: 1, name: d.media }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: d.uploadFile })).toBeVisible();
});

test("Einstellungen laden", async ({ page }) => {
  await page.goto("/dashboard/settings");
  await expect(
    page.getByRole("heading", { level: 1, name: d.settings }),
  ).toBeVisible();
});

test("E-Mail zu einer Aktivität lädt", async ({ page }) => {
  await page.goto("/dashboard/events");
  const firstEvent = page.locator('a[href^="/dashboard/events/"]').first();
  const empty = page.getByText(d.noItemsAvailable);
  await expect(firstEvent.or(empty)).toBeVisible();
  test.skip(await empty.isVisible(), "Keine Aktivitäten vorhanden");

  const href = await firstEvent.getAttribute("href");
  await page.goto(`${href}/mail`);
  await expect(page).toHaveURL(/\/dashboard\/events\/\d+\/mail$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("Ausloggen ist ein Button und führt zur Startseite", async ({ page }) => {
  await page.goto("/dashboard/pages");
  const logout = page
    .getByRole("complementary")
    .getByRole("button", { name: d.logout });
  await expect(logout).toBeVisible();
  await expect(
    page.getByRole("complementary").getByRole("link", { name: d.logout }),
  ).toHaveCount(0);

  await logout.click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();
});
