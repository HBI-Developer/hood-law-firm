import { expect, gotoMobile, test } from "../fixtures";
import { recordFinding } from "../helpers/findings";

const PAGES = ["/", "/contact", "/careers", "/blog"] as const;
const MIN_TARGET = 44;

test.describe("Mobile touch targets", () => {
  for (const route of PAGES) {
    test(`${route} interactive controls audit`, async ({ page }, testInfo) => {
      const overlayStuck = await gotoMobile(page, route);

      const audit: {
        total: number;
        tooSmall: Array<{ tag: string; text: string; width: number; height: number }>;
        zoomDisabled?: boolean;
        overlayStuck?: boolean;
      } = await page.evaluate((minSize) => {
        const controls = Array.from(
          document.querySelectorAll<HTMLElement>(
            "button, a[href], input:not([type=hidden]), select, textarea, [role=button]",
          ),
        );
        const tooSmall = controls
          .filter((element) => {
            // The phone field's tap target is its bordered wrapper; the inner
            // libphonenumber <input> is only the text box (~29px tall).
            const target =
              element instanceof HTMLInputElement
                ? (element.closest(".phone-input-container") ?? element)
                : element;
            const rect = target.getBoundingClientRect();
            const style = getComputedStyle(element);
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              style.visibility !== "hidden" &&
              (rect.width < minSize || rect.height < minSize)
            );
          })
          .map((element) => ({
            tag: element.tagName.toLowerCase(),
            text: (element.textContent || element.getAttribute("aria-label") || "")
              .trim()
              .slice(0, 40),
            width: Math.round(element.getBoundingClientRect().width),
            height: Math.round(element.getBoundingClientRect().height),
          }));

        return {
          total: controls.length,
          tooSmall,
          zoomDisabled: document
            .querySelector('meta[name="viewport"]')
            ?.getAttribute("content")
            ?.includes("user-scalable=no"),
        };
      }, MIN_TARGET);

      audit.overlayStuck = overlayStuck;
      recordFinding(`touch-targets-${testInfo.project.name}-${route.replace(/\W/g, "-")}`, audit);
      expect(audit.zoomDisabled, "viewport zoom is disabled").not.toBe(true);
      expect(
        audit.tooSmall.map((t) => `${t.tag} "${t.text}" ${t.width}x${t.height}`),
        `touch targets below ${MIN_TARGET}px on ${route}`,
      ).toEqual([]);
    });
  }
});
