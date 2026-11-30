import { expect, gotoLocalized, openLanguageSwitcher, test } from "../fixtures";

test.describe("Localization and RTL", () => {
  test("root path resolves to the default locale", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("language cookie selects the locale on the root path", async ({ page }) => {
    await page
      .context()
      .addCookies([{ name: "language", value: "ImFyIg==", url: "http://localhost:5173" }]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/ar\/?$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("direct Arabic deep link renders RTL and Arabic navigation", async ({ page }) => {
    await gotoLocalized(page, "/about", "ar");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const firstLink = page.locator('nav a[href^="/ar/"]').first();
    expect(await firstLink.count()).toBeGreaterThan(0);
  });

  test("language switch preserves the current path and query", async ({ page }) => {
    await gotoLocalized(page, "/about?ref=e2e");
    await (await openLanguageSwitcher(page)).click();
    await expect(page).toHaveURL(/\/ar\/about\?ref=e2e$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("switching back from Arabic restores English", async ({ page }) => {
    await gotoLocalized(page, "/contact", "ar");
    await (await openLanguageSwitcher(page)).click();
    await expect(page).toHaveURL(/\/en\/contact$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("navigation links follow the URL locale on a deep link", async ({ page }) => {
    await gotoLocalized(page, "/services", "ar");
    const links = await page
      .locator('nav a[href^="/"]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute("href")));
    expect(links.length).toBeGreaterThan(0);
    const wrongLocale = links.filter((href) => href && href !== "/" && !href.startsWith("/ar"));
    expect(wrongLocale, `links using the wrong locale: ${wrongLocale.join(", ")}`).toEqual([]);
  });
});
