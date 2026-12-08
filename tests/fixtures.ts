import type { Page } from "@playwright/test";
import { test as base, expect } from "@playwright/test";
import { firstArticleSlug } from "./helpers/data";
import { mockExternalServices } from "./helpers/mocks";

/** Every spec gets deterministic third-party responses unless it opts out. */
export const test = base.extend<{ autoMocks: void }>({
  autoMocks: [
    async ({ page }, use) => {
      await mockExternalServices(page);
      await use();
    },
    { auto: true },
  ],
});

export { expect };

export const ROUTES = [
  "/",
  "/about",
  "/services",
  "/service/corporate",
  "/blog",
  `/article/${firstArticleSlug("en")}`,
  "/careers",
  "/contact",
  "/legal/privacy-policy",
] as const;

export type Locale = "en" | "ar";

export async function gotoLocalized(
  page: Page,
  path = "/",
  locale: Locale = "en",
  waitUntil: "load" | "domcontentloaded" = "load",
) {
  const cleanPath = path === "/" ? "" : path;
  await page.goto(`/${locale}${cleanPath}`, { waitUntil });
  await waitForAppReady(page);
}

/** The global loading overlay is removed only after images settle. */
export async function waitForAppReady(page: Page, timeout = 20_000) {
  // The critical-CSS paint gate (html.js-css-pending) also makes the overlay
  // "hidden" for visibility checks, so wait for the gate to lift first; only
  // then does the overlay check mean it was actually unmounted.
  await expect(page.locator("html")).not.toHaveClass(/js-css-pending/, { timeout });
  await expect(page.locator('[class*="z-200"]')).toBeHidden({ timeout });
}

/** The fixed disclaimer banner covers dialog footers; dismiss it for interactions. */
export async function dismissDisclaimer(page: Page) {
  const banner = page
    .locator('[class*="bottom-6"]')
    .filter({ hasText: /important disclaimer|تنويه مهم/i })
    .first();
  if (await banner.isVisible()) {
    try {
      await banner.locator("button").click({ timeout: 3_000 });
      await expect(banner).toBeHidden({ timeout: 3_000 });
    } catch {
      // A stuck loading overlay can block the click; recorded by mobile specs.
    }
  }
}

/** Mobile-safe navigation: records a stuck loading overlay instead of failing. */
export async function gotoMobile(page: Page, path = "/", locale: Locale = "en") {
  const cleanPath = path === "/" ? "" : path;
  await page.goto(`/${locale}${cleanPath}`, { waitUntil: "load" });
  try {
    await waitForAppReady(page, 8_000);
    return false;
  } catch {
    return true;
  }
}

export async function openLanguageSwitcher(page: Page) {
  const width = page.viewportSize()?.width ?? 1280;
  if (width < 768) {
    await page.getByRole("button", { name: /open menu/i }).click();
  }
  return page
    .locator("button:visible")
    .filter({ hasText: /english|عربي/i })
    .first();
}

export async function switchLanguage(page: Page) {
  await (await openLanguageSwitcher(page)).click();
  await expect(page).toHaveURL(/\/(en|ar)(\/|$)/);
  await waitForAppReady(page);
}
