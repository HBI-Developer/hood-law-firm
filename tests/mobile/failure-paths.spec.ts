import { test } from "../fixtures";
import { recordFinding } from "../helpers/findings";

test("loading overlay clears when external media fails", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await page.route(/images\.unsplash\.com|plus\.unsplash\.com|ftp\.osuosl\.org/, (route) =>
    route.abort(),
  );
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(5_000);

  const stuck = await page
    .locator('[class*="z-200"]')
    .isVisible()
    .catch(() => false);
  const state = await page
    .evaluate(() => ({
      htmlOverflowY: getComputedStyle(document.documentElement).overflowY,
      scrollHeight: document.documentElement.scrollHeight,
    }))
    .catch(() => null);

  recordFinding(`media-failure-${testInfo.project.name}`, { stuck, state });
});
