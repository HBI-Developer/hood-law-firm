import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, gotoLocalized, test } from "../fixtures";
import { firstArticleSlug } from "../helpers/data";
import { inspectVisualState } from "../helpers/visual";

const PAGES = [
  ["/", "home"],
  ["/blog", "blog"],
  [`/article/${firstArticleSlug("en")}`, "article"],
  ["/contact", "contact"],
  ["/careers", "careers"],
] as const;

const ROOT = path.join(process.cwd(), "reports", "e2e");

for (const locale of ["en", "ar"] as const) {
  for (const [route, name] of PAGES) {
    test(`${locale} ${name} layout`, async ({ page }, testInfo) => {
      await gotoLocalized(page, route, locale);
      const id = `${testInfo.project.name}-${locale}-${name}`;
      const imageDir = path.join(ROOT, "screenshots");
      mkdirSync(imageDir, { recursive: true });
      await page.screenshot({ path: path.join(imageDir, `${id}.png`) });

      const diagnostics = await inspectVisualState(page);
      mkdirSync(path.join(ROOT, "visual"), { recursive: true });
      writeFileSync(path.join(ROOT, "visual", `${id}.json`), JSON.stringify(diagnostics, null, 2));

      expect(diagnostics.brokenImages, `broken images on ${id}`).toEqual([]);
      expect(diagnostics.unsizedImages, `images without reserved space on ${id}`).toEqual([]);
      expect(diagnostics.viewport.width).toBe(page.viewportSize()?.width);
      expect(diagnostics.htmlOverflowY, `viewport scroll locked on ${id}`).toBe("visible");
      expect(diagnostics.canScroll, `viewport cannot scroll on ${id}`).toBe(true);
      expect(diagnostics.horizontalOverflow, `horizontal overflow on ${id}`).toBeLessThanOrEqual(2);
    });
  }
}
