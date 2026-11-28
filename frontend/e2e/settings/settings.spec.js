import { test, expect, t } from "../fixtures.js";
import { apiContext, getJson, putJson } from "../helpers/api.js";

const d = t.dashboard;

// Alle Tests ändern denselben Settings-Datensatz. Sie laufen deshalb
// nacheinander (fullyParallel: false im Projekt "settings").

let api;
let original;

test.beforeAll(async () => {
  api = await apiContext();
  original = await getJson(api, "settings");
});

// Nach jedem Test den Ursprungszustand wiederherstellen.
test.afterEach(async () => {
  await putJson(api, "settings", original);
});

test.afterAll(async () => {
  await api?.dispose();
});

// ---------- Helfer ----------

const uid = () => `e2e-${Date.now().toString(36)}`;

async function openSettings(page) {
  await page.goto("/dashboard/settings");
  await expect(page.locator("#siteTitle")).toHaveValue(original.site_title);
}

/** Karte (Card) mit dem gegebenen Abschnittstitel. */
function section(page, title) {
  return page
    .getByRole("heading", { level: 2, name: title, exact: true })
    .locator("xpath=ancestor::div[contains(@class,'space-y-6')][1]");
}

/** Feld-Block (Label + Inhalt) innerhalb eines Grid-Elements. */
function fieldBlock(page, label) {
  return page.locator("label", { hasText: label }).locator("xpath=..");
}

async function toggle(scope) {
  await scope.locator("label:has(input[type=checkbox])").click();
}

async function save(page, { expectStatus = 200 } = {}) {
  const responsePromise = page.waitForResponse(
    (r) => r.url().endsWith("/api/settings") && r.request().method() === "PUT",
  );
  await page.getByRole("button", { name: d.saveChanges }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(expectStatus);
  if (expectStatus === 200) {
    await expect(page.getByText(d.settingsUpdated)).toBeVisible();
  }
  return response;
}

async function currentSettings() {
  return getJson(api, "settings");
}

function cssVar(page, name) {
  return page.evaluate(
    (n) => document.documentElement.style.getPropertyValue(n).trim(),
    name,
  );
}

// ---------- Darstellung ----------

test("zeigt Titel, Speichern-Button und alle Bereiche", async ({ page }) => {
  await openSettings(page);

  await expect(
    page.getByRole("heading", { level: 1, name: d.settings }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: d.saveChanges })).toBeVisible();

  for (const title of [
    d.generalSettings,
    d.designSettings,
    d.pageSettings,
    d.midataSettings,
    d.raisenowSettings,
    d.footerSettings,
    d.alertBannerSettings,
  ]) {
    await expect(
      page.getByRole("heading", { level: 2, name: title, exact: true }),
    ).toBeVisible();
  }

  for (const label of [d.divisionLogo, d.websiteIcon, d.socialIcon]) {
    await expect(fieldBlock(page, label).getByRole("button")).toBeVisible();
  }
  await expect(page.getByText(d.socialIconInfo)).toBeVisible();
  await expect(page.getByText(d.midataApiKeyInfo)).toBeVisible();
  await expect(page.getByText(d.raisenowUuidInfo)).toBeVisible();
});

test("Felder sind mit den gespeicherten Werten vorausgefüllt", async ({
  page,
}) => {
  await openSettings(page);
  const o = original;

  await expect(page.locator("#divisionName")).toHaveValue(o.division_name);
  await expect(page.locator("#navbarPosition")).toHaveValue(
    o.navbar_position ?? "top",
  );
  await expect(page.locator("#fontSize")).toHaveValue(
    String(o.font_size ?? ""),
  );
  for (const n of [1, 2, 3]) {
    await expect(page.locator(`#fontWeightHeading${n}`)).toHaveValue(
      String(o[`font_weight_heading_${n}`] ?? ""),
    );
  }
  for (const [id, key] of [
    ["primaryColor", "primary_color"],
    ["secondaryColor", "secondary_color"],
    ["navbarFontColor", "navbar_font_color"],
    ["sideBgColor", "side_bg_color"],
  ]) {
    if (o[key]) {
      await expect(page.locator(`#${id}`)).toHaveValue(o[key].toLowerCase());
    }
  }
  await expect(page.locator("#notFoundPage")).toHaveValue(
    o.not_found_page_id ? String(o.not_found_page_id) : "",
  );
  await expect(page.locator("#midataId")).toHaveValue(
    String(o.midata_id ?? ""),
  );
  await expect(page.locator("#midataApiKey")).toHaveValue(
    o.midata_api_key ?? "",
  );
  await expect(page.locator("#raisenowUuid")).toHaveValue(
    o.raisenow_uuid ?? "",
  );

  const isRegion = section(page, d.pageSettings).locator(
    "input[type=checkbox]",
  );
  await (o.is_region
    ? expect(isRegion).toBeChecked()
    : expect(isRegion).not.toBeChecked());

  const showAlert = section(page, d.alertBannerSettings).locator(
    "input[type=checkbox]",
  );
  await (o.show_alert
    ? expect(showAlert).toBeChecked()
    : expect(showAlert).not.toBeChecked());
});

test("Auswahllisten enthalten die erwarteten Optionen", async ({ page }) => {
  await openSettings(page);

  await expect(page.locator("#navbarPosition option")).toHaveText([
    d.navbarTop,
    d.navbarBetweenHeaderAndContent,
  ]);

  await expect(page.locator("#fontWeightHeading1 option")).toHaveCount(
    9 + 1, // 100–900 plus leere Option
  );

  const pages = await getJson(api, "pages", { limit: 100 });
  const notFound = page.locator("#notFoundPage option");
  await expect(notFound).toHaveCount(pages.data.length + 1);
  await expect(notFound.first()).toHaveText("-");
});

// ---------- Speichern ----------

test("Seitentitel und Abteilungsname werden gespeichert und auf der Website angezeigt", async ({
  page,
}) => {
  const siteTitle = `Titel ${uid()}`;
  const divisionName = `Abteilung ${uid()}`;

  await openSettings(page);
  await page.locator("#siteTitle").fill(siteTitle);
  await page.locator("#divisionName").fill(divisionName);
  await save(page);

  const saved = await currentSettings();
  expect(saved.site_title).toBe(siteTitle);
  expect(saved.division_name).toBe(divisionName);

  await page.reload();
  await expect(page.locator("#siteTitle")).toHaveValue(siteTitle);
  await expect(page.locator("#divisionName")).toHaveValue(divisionName);

  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: siteTitle }),
  ).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(`\\| ${divisionName}$`));
});

test("leerer Seitentitel wird vom Backend abgelehnt", async ({ page }) => {
  await openSettings(page);
  await page.locator("#siteTitle").fill("");
  await save(page, { expectStatus: 422 });

  await expect(page.locator("#siteTitle")).toHaveClass(/border-red-500/);
  await expect(
    page.locator("#siteTitle").locator("xpath=following-sibling::div").last(),
  ).not.toBeEmpty();

  expect((await currentSettings()).site_title).toBe(original.site_title);
});

test("Farben und Schrift werden gespeichert und als CSS-Variablen gesetzt", async ({
  page,
}) => {
  const values = {
    primaryColor: "#123456",
    secondaryColor: "#abcdef",
    navbarFontColor: "#010203",
    sideBgColor: "#fedcba",
  };

  await openSettings(page);
  for (const [id, color] of Object.entries(values)) {
    await page.locator(`#${id}`).fill(color);
  }
  await page.locator("#fontSize").fill("19");
  await page.locator("#fontWeightHeading1").selectOption("800");
  await page.locator("#fontWeightHeading2").selectOption("500");
  await page.locator("#fontWeightHeading3").selectOption("100");
  await save(page);

  const saved = await currentSettings();
  expect(saved).toMatchObject({
    primary_color: values.primaryColor,
    secondary_color: values.secondaryColor,
    navbar_font_color: values.navbarFontColor,
    side_bg_color: values.sideBgColor,
    font_size: 19,
    font_weight_heading_1: 800,
    font_weight_heading_2: 500,
    font_weight_heading_3: 100,
  });

  await page.goto("/");
  await expect
    .poll(() => cssVar(page, "--primary-color"))
    .toBe(values.primaryColor);
  expect(await cssVar(page, "--secondary-color")).toBe(values.secondaryColor);
  expect(await cssVar(page, "--side-bg-color")).toBe(values.sideBgColor);
  expect(await cssVar(page, "--main-font-size")).toBe("19px");
  expect(await cssVar(page, "--font-weight-h1")).toBe("800");
  expect(await cssVar(page, "--font-weight-h2")).toBe("500");
  expect(await cssVar(page, "--font-weight-h3")).toBe("100");

  // Menülinks verwenden die Navbar-Schriftfarbe.
  await expect(
    page
      .getByRole("navigation")
      .getByRole("link")
      .filter({ hasText: /\S/ })
      .first(),
  ).toHaveCSS("color", "rgb(1, 2, 3)");
});

test("Navigationsposition wird gespeichert", async ({ page }) => {
  const other =
    original.navbar_position === "top" ? "between_header_and_content" : "top";

  await openSettings(page);
  await page.locator("#navbarPosition").selectOption(other);
  await save(page);

  expect((await currentSettings()).navbar_position).toBe(other);
  await page.reload();
  await expect(page.locator("#navbarPosition")).toHaveValue(other);
});

test("Logo kann über die Medienauswahl geändert werden", async ({ page }) => {
  const files = await getJson(api, "files", {
    per_page: 100,
    extensions: "svg,png,jpg,jpeg,gif,webp",
  });
  const candidate = files.data.find((f) => f.id !== original.division_logo_id);
  test.skip(!candidate, "Keine alternative Bilddatei vorhanden");

  await openSettings(page);
  await fieldBlock(page, d.divisionLogo).getByRole("button").click();

  const modal = page
    .getByRole("heading", { level: 3, name: d.files })
    .locator("xpath=ancestor::div[contains(@class,'rounded-xl')][1]");
  await expect(modal).toBeVisible();

  await modal.getByTitle(candidate.name, { exact: true }).first().click();
  await modal.getByRole("button", { name: d.confirm }).click();
  await expect(modal).toBeHidden();

  await save(page);
  expect((await currentSettings()).division_logo_id).toBe(candidate.id);
});

test("Medienauswahl kann ohne Änderung abgebrochen werden", async ({
  page,
}) => {
  await openSettings(page);
  await fieldBlock(page, d.websiteIcon).getByRole("button").click();
  await expect(
    page.getByRole("heading", { level: 3, name: d.files }),
  ).toBeVisible();

  await page.getByRole("button", { name: d.cancel }).click();
  await expect(
    page.getByRole("heading", { level: 3, name: d.files }),
  ).toBeHidden();

  await save(page);
  expect((await currentSettings()).website_icon_id).toBe(
    original.website_icon_id,
  );
});

test("404-Seite wird gespeichert und bei unbekannten Pfaden angezeigt", async ({
  page,
}) => {
  const pages = await getJson(api, "pages", { limit: 100 });
  const target = pages.data.find(
    (p) => p.route && p.id !== original.not_found_page_id,
  );
  test.skip(!target, "Keine geeignete Seite vorhanden");

  await openSettings(page);
  await page.locator("#notFoundPage").selectOption(String(target.id));
  await save(page);
  expect((await currentSettings()).not_found_page_id).toBe(target.id);

  await page.goto(`/${uid()}-gibt-es-nicht`);
  await expect(page).toHaveTitle(new RegExp(`^${target.title} \\|`));

  // Zurücksetzen auf "-" speichert null.
  await page.goto("/dashboard/settings");
  await page.locator("#notFoundPage").selectOption("");
  await save(page);
  expect((await currentSettings()).not_found_page_id).toBeNull();
});

test("Regionsmodus benennt Gruppen in Abteilungen um", async ({ page }) => {
  await openSettings(page);
  await toggle(section(page, d.pageSettings));
  await save(page);

  const isRegion = !original.is_region;
  expect(Boolean((await currentSettings()).is_region)).toBe(isRegion);

  await page.goto("/dashboard/groups");
  const expected = isRegion ? d.divisions : d.groups;
  await expect(
    page.getByRole("heading", { level: 1, name: expected }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary").getByRole("link", { name: expected }),
  ).toHaveAttribute("href", "/dashboard/groups");
});

test("RaiseNow-UUID wird gespeichert", async ({ page }) => {
  const value = uid();
  await openSettings(page);
  await page.locator("#raisenowUuid").fill(value);
  await save(page);
  expect((await currentSettings()).raisenow_uuid).toBe(value);
});

test("MiData-Felder werden mitgesendet, ohne sie zu verändern", async ({
  page,
}) => {
  // Die MiData-ID steuert die Rollenvergabe beim Login und wird deshalb
  // nicht verändert, nur geprüft, dass Speichern sie unverändert lässt.
  await openSettings(page);
  await save(page);
  const saved = await currentSettings();
  expect(saved.midata_id).toBe(original.midata_id);
  expect(saved.midata_api_key).toBe(original.midata_api_key);
});

test("Kontakt im Footer wird gespeichert und im Footer angezeigt", async ({
  page,
}) => {
  const text = `Kontakt ${uid()}`;

  await openSettings(page);
  const editor = section(page, d.footerSettings).locator(".ProseMirror");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(text);
  await save(page);

  expect((await currentSettings()).contact_in_footer).toContain(text);

  await page.goto("/");
  await expect(page.getByText(text)).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: t.page.contactTitle }),
  ).toBeVisible();
});

test("Alert-Banner kann aktiviert, konfiguriert und deaktiviert werden", async ({
  page,
}) => {
  const alertSection = () => section(page, d.alertBannerSettings);
  const text = `Alert ${uid()}`;
  const url = "https://example.com/e2e";

  // Ausgangszustand: Banner aus.
  await putJson(api, "settings", { ...original, show_alert: false });
  await openSettings(page);
  await expect(page.locator("#alertText")).toBeHidden();

  await toggle(alertSection());
  await expect(page.locator("#alertText")).toBeVisible();
  await expect(page.locator("#alertUrl")).toBeVisible();
  await expect(page.locator("#alertTextColor")).toBeAttached();
  await expect(page.locator("#alertBgColor")).toBeAttached();

  await page.locator("#alertText").fill(text);
  await page.locator("#alertUrl").fill(url);
  await page.locator("#alertTextColor").fill("#111111");
  await page.locator("#alertBgColor").fill("#eeeeee");
  await save(page);

  expect(await currentSettings()).toMatchObject({
    show_alert: 1,
    alert_text: text,
    alert_url: url,
    alert_text_color: "#111111",
    alert_bg_color: "#eeeeee",
  });

  // Öffentliche Website zeigt den Banner mit Link und Farben.
  await page.goto("/");
  const banner = page.getByRole("link", { name: text });
  await expect(banner).toBeVisible();
  await expect(banner).toHaveAttribute("href", url);
  const bar = banner.locator(
    "xpath=ancestor::div[contains(@class,'fixed')][1]",
  );
  await expect(bar).toHaveCSS("background-color", "rgb(238, 238, 238)");
  await expect(bar).toHaveCSS("color", "rgb(17, 17, 17)");

  // Deaktivieren blendet ihn wieder aus.
  await page.goto("/dashboard/settings");
  await expect(page.locator("#alertText")).toBeVisible();
  await toggle(alertSection());
  await expect(page.locator("#alertText")).toBeHidden();
  await save(page);
  expect((await currentSettings()).show_alert).toBe(0);

  await page.goto("/");
  await expect(page.getByRole("navigation")).toBeVisible();
  await expect(page.getByText(text)).toBeHidden();
});
