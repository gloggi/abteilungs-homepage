import { test, expect, t } from "../fixtures.js";

test("Startseite lädt mit Navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
});

test("Menülink öffnet eine Unterseite", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation");
  await expect(nav).toBeVisible();
  const link = nav.locator('a[href^="/"]:not([href="/"])').first();
  test.skip((await link.count()) === 0, "Keine Menülinks vorhanden");

  const href = await link.getAttribute("href");
  await link.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  await expect(page.getByRole("navigation")).toBeVisible();
});

test("Blog-Übersicht und Beitrag laden", async ({ page }) => {
  await page.goto("/blog");
  await expect(
    page.getByRole("heading", { level: 1, name: t.dashboard.blogOverview }),
  ).toBeVisible();

  const post = page.locator('a[href^="/blog/"]').first();
  await post.waitFor({ timeout: 5000 }).catch(() => {});
  test.skip((await post.count()) === 0, "Keine Blog-Beiträge vorhanden");

  await post.click();
  await expect(page).toHaveURL(/\/blog\/.+/);
  await expect(page.getByRole("navigation")).toBeVisible();
});

test("Login-Seite zeigt MiData-Button", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText(t.dashboard.viaPbsMiData)).toBeVisible();
});

test("Dashboard ohne Login leitet zum Login weiter", async ({ page }) => {
  await page.goto("/dashboard/pages");
  await expect(page).toHaveURL(/\/login$/);
});
