import { mkdirSync } from "node:fs";
import path from "node:path";
import { expect, gotoMobile, test, waitForAppReady } from "../fixtures";
import { recordFinding } from "../helpers/findings";
import { inspectVisualState } from "../helpers/visual";

const ROUTES = ["/", "/contact", "/careers", "/blog"] as const;

for (const locale of ["en", "ar"] as const) {
  for (const route of ROUTES) {
    test(`${locale}${route} survives rotation`, async ({ page }, testInfo) => {
      test.setTimeout(120_000);
      const overlayStuck = await gotoMobile(page, route, locale);
      const portrait = await inspectVisualState(page);
      const before = page.viewportSize();
      expect(before).not.toBeNull();
      if (!before) throw new Error("page viewport is not configured");

      await page.setViewportSize({ width: before.height, height: before.width });
      await page.waitForTimeout(600);
      let landscapeOverlayStuck = false;
      try {
        await waitForAppReady(page, 8_000);
      } catch {
        landscapeOverlayStuck = true;
      }

      const landscape = await inspectVisualState(page);
      expect(landscape.brokenImages, "broken images after rotation").toEqual([]);
      expect(Math.abs(landscape.viewport.width - before.height)).toBeLessThanOrEqual(6);
      expect(Math.abs(landscape.viewport.height - before.width)).toBeLessThanOrEqual(6);
      await expect(page.locator("h1, h2").first()).toBeVisible();

      const id = `${testInfo.project.name}-${locale}-${route.replace(/\W/g, "-")}`;
      recordFinding(`orientation-${id}`, {
        overlayStuck,
        landscapeOverlayStuck,
        portrait,
        landscape,
      });

      const dir = path.join(process.cwd(), "reports", "e2e", "mobile", "screenshots");
      mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, `rotation-${id}.png`) });
    });
  }
}
