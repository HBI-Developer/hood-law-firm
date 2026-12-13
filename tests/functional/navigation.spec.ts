import { dismissDisclaimer, expect, gotoLocalized, ROUTES, test } from "../fixtures";

test.describe("Navigation and routing", () => {
  for (const route of ROUTES) {
    test(`${route} renders without a server error`, async ({ page }) => {
      await gotoLocalized(page, route);
      await expect(page.locator("h1, h2").first()).toBeVisible();
      const body = (await page.locator("body").textContent()) ?? "";
      expect(body).not.toMatch(/Internal Server Error|An unexpected error occurred/i);
    });
  }

  test("desktop navigation reaches every top-level page", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 1280) < 768, "desktop-only navigation");
    test.setTimeout(120_000);
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    for (const [href] of [
      ["/en/about", /about/i],
      ["/en/services", /service/i],
      ["/en/contact", /contact/i],
      ["/en/careers", /career/i],
      ["/en/blog", /blog/i],
    ] as const) {
      await page.locator(`nav a[href="${href}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`${href.replace("/", "\\/")}$`));
      await expect(page.locator("h1, h2").first()).toBeVisible();
      expect((await page.locator("body").textContent()) ?? "").not.toMatch(
        /unexpected error occurred/i,
      );
      await gotoLocalized(page, "/");
    }
  });

  test("footer legal links open their documents", async ({ page }) => {
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    for (const slug of ["terms-and-conditions", "privacy-policy", "cookies-policy"]) {
      await page.locator(`a[href="/en/legal/${slug}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`/en/legal/${slug}$`));
      await gotoLocalized(page, "/");
    }
  });

  test("unknown route shows the not-found page", async ({ page }) => {
    await page.goto("/en/definitely-missing-page");
    await expect(page.locator("body")).toContainText(/404|not found/i);
  });

  test("service detail renders its content sections and CTA", async ({ page }) => {
    await gotoLocalized(page, "/service/corporate");
    await expect(page.locator("h1, h2").first()).toBeVisible();
    const text = (await page.locator("main").textContent()) ?? "";
    expect(text.length).toBeGreaterThan(300);
    const cta = page.locator('main a[href*="/en/contact"]').last();
    await expect(cta).toBeVisible();
  });

  test("unknown service slug shows the not-found page", async ({ page }) => {
    await page.goto("/en/service/no-such-service");
    await expect(page.locator("body")).toContainText(/404|not found/i);
  });

  test("mobile menu opens, navigates and closes", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 768, "mobile-only behaviour");

    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await page.getByRole("button", { name: /open menu/i }).click();
    await expect(page.getByText("Menu")).toBeVisible();
    await page.locator('nav a[href="/en/about"]').last().click();
    await expect(page).toHaveURL(/\/en\/about$/);
    await expect(page.getByText("Menu")).toBeHidden();
  });

  test("desktop header hides the mobile menu trigger", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, "desktop-only behaviour");
    await gotoLocalized(page, "/");
    await expect(page.getByRole("button", { name: /open menu/i })).toBeHidden();
  });
});
