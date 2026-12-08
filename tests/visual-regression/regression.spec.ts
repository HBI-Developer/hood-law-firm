import { expect, gotoLocalized, test } from "../fixtures";
import { firstArticleSlug } from "../helpers/data";

const PAGES = [
  ["/", "home"],
  ["/blog", "blog"],
  [`/article/${firstArticleSlug("en")}`, "article"],
  ["/contact", "contact"],
] as const;

/**
 * Pixel-regression baselines complement the DOM diagnostics in
 * tests/visual/layout.spec.ts. First run records baselines under
 * regression.spec.ts-snapshots/; later runs diff against them.
 * Reduced motion is set per-project in playwright.config.ts so carousels
 * and entrance animations are deterministic.
 */
for (const locale of ["en", "ar"] as const) {
  for (const [route, name] of PAGES) {
    test(`${locale} ${name} screenshot regression`, async ({ page }) => {
      await gotoLocalized(page, route, locale);
      // Freeze any JS/CSS-driven motion (carousels, marquees) the reduced-motion
      // emulation does not stop, then pin scroll to the top for a stable frame.
      await page.addStyleTag({
        content:
          "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;scroll-behavior:auto!important}",
      });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(700);
      await expect(page).toHaveScreenshot(`${locale}-${name}.png`, {
        fullPage: true,
        maxDiffPixelRatio: 0.02,
        animations: "disabled",
        timeout: 15_000,
      });
    });
  }
}
