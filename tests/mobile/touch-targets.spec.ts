import { expect, gotoMobile, test } from "../fixtures";
import { recordFinding } from "../helpers/findings";

const PAGES = ["/", "/contact", "/careers", "/blog"] as const;
const MIN_TARGET = 44; // standalone controls (buttons, inputs, selects)
const MIN_LINK_TARGET = 24; // inline text links: WCAG 2.5.8 AA minimum

test.describe("Mobile touch targets", () => {
  for (const route of PAGES) {
    test(`${route} interactive controls audit`, async ({ page }, testInfo) => {
      const overlayStuck = await gotoMobile(page, route);

      const audit: {
        total: number;
        tooSmall: Array<{ tag: string; text: string; width: number; height: number }>;
        zoomDisabled?: boolean;
        overlayStuck?: boolean;
      } = await page.evaluate(
        ({ minSize, minLinkSize }) => {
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
              // Inline text links (footer/nav lists) get the WCAG AA floor;
              // everything else must meet the 44px platform guideline.
              const threshold = element.tagName === "A" ? minLinkSize : minSize;
              return (
                rect.width > 0 &&
                rect.height > 0 &&
                style.visibility !== "hidden" &&
                (rect.width < threshold || rect.height < threshold)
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
        },
        { minSize: MIN_TARGET, minLinkSize: MIN_LINK_TARGET },
      );

      audit.overlayStuck = overlayStuck;
      recordFinding(`touch-targets-${testInfo.project.name}-${route.replace(/\W/g, "-")}`, audit);
      expect(audit.zoomDisabled, "viewport zoom is disabled").not.toBe(true);
      const format = (t: (typeof audit.tooSmall)[number]) =>
        `${t.tag} "${t.text}" ${t.width}x${t.height}`;
      expect(
        audit.tooSmall.filter((t) => t.tag !== "a").map(format),
        `controls below ${MIN_TARGET}px on ${route}`,
      ).toEqual([]);
      expect(
        audit.tooSmall.filter((t) => t.tag === "a").map(format),
        `links below WCAG ${MIN_LINK_TARGET}px on ${route}`,
      ).toEqual([]);
    });
  }
});
