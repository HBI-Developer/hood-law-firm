import { dismissDisclaimer, expect, gotoMobile, test } from "../fixtures";
import { recordFinding } from "../helpers/findings";

test("vertical touch swipe scrolls the page", async ({ page }, testInfo) => {
  const browser = page.context().browser()?.browserType().name();
  if (browser !== "chromium") test.skip(true, "CDP touch events are Chromium-only");

  const overlayStuck = await gotoMobile(page, "/");
  await dismissDisclaimer(page);
  const session = await page.context().newCDPSession(page);
  const viewport = page.viewportSize();
  expect(viewport, "page viewport must be configured").not.toBeNull();
  if (!viewport) throw new Error("page viewport is not configured");
  const { width, height } = viewport;
  const x = Math.round(width / 2);

  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: Math.round(height * 0.75) }],
  });
  for (let step = 1; step <= 5; step++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: Math.round(height * 0.75) - step * 60 }],
    });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(500);

  const scrollY = await page.evaluate(() => window.scrollY);
  recordFinding(`touch-scroll-${testInfo.project.name}`, { scrollY, overlayStuck });
});

test("language switch keeps RTL layout usable", async ({ page }, testInfo) => {
  const viewport = page.viewportSize();
  expect(viewport, "page viewport must be configured").not.toBeNull();
  if (!viewport) throw new Error("page viewport is not configured");
  const width = viewport.width;
  const overlayStuck = await gotoMobile(page, "/about");
  await dismissDisclaimer(page);

  let switcherUnreachable = false;
  if (width < 768 && !overlayStuck) {
    try {
      await page.getByRole("button", { name: /open menu/i }).click({ timeout: 3_000 });
      await expect(page.getByText("Menu")).toBeVisible({ timeout: 3_000 });
    } catch {
      // Overlay can block the menu; recorded via overlayStuck.
    }
  }

  const switcher = page.locator("button").filter({ hasText: /عربي/ }).first();
  const inViewport = await switcher
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    })
    .catch(() => false);
  switcherUnreachable = !inViewport;

  // Trigger the React handler directly when the control is outside a short viewport.
  await switcher.evaluate((element) => (element as HTMLElement).click()).catch(() => {});

  await expect(page).toHaveURL(/\/ar\/about$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl", { timeout: 10_000 });

  const state = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
  }));
  recordFinding(`rtl-switch-${testInfo.project.name}`, {
    width,
    switcherUnreachable,
    overlayStuck,
    ...state,
  });
});
