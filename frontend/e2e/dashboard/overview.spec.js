import { test, expect, t } from "../fixtures.js";

const d = t.dashboard;

// Alle Übersichtsseiten, die auf OverviewTemplate + EntityTable basieren.
const overviews = [
  { path: "pages", title: d.pages },
  { path: "blogposts", title: d.blogPosts },
  { path: "groups", title: d.groups },
  { path: "contacts", title: d.contacts },
  { path: "sections", title: d.sections },
  { path: "events", title: d.events },
  { path: "camps", title: d.camps },
  { path: "locations", title: d.locations },
  { path: "faqs", title: d.faqs },
  { path: "forms", title: d.forms },
  { path: "users", title: d.users },
  { path: "tags", title: d.tags },
];

for (const { path, title } of overviews) {
  test.describe(`Dashboard: ${title}`, () => {
    test("Übersicht lädt", async ({ page }) => {
      await page.goto(`/dashboard/${path}`);

      await expect(
        page.getByRole("heading", { level: 1, name: title }),
      ).toBeVisible();

      // Entweder mindestens ein Eintrag oder der leere Zustand.
      const rows = page.locator(`a[href^="/dashboard/${path}/"]`);
      const empty = page.getByText(d.noItemsAvailable);
      await expect(rows.first().or(empty)).toBeVisible();
    });

    test("Detailseite lädt", async ({ page }) => {
      await page.goto(`/dashboard/${path}`);

      const firstRow = page.locator(`a[href^="/dashboard/${path}/"]`).first();
      const empty = page.getByText(d.noItemsAvailable);
      await expect(firstRow.or(empty)).toBeVisible();
      test.skip(await empty.isVisible(), "Keine Einträge vorhanden");

      await firstRow.click();
      await expect(page).toHaveURL(new RegExp(`/dashboard/${path}/\\d+`));
      // Titel wird nach dem Laden der Daten gesetzt.
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(/\S/);

      // Zurück-Button führt wieder zur Übersicht.
      await page.locator(`a[href="/dashboard/${path}"]`).last().click();
      await expect(page).toHaveURL(new RegExp(`/dashboard/${path}$`));
    });
  });
}
