import { dismissDisclaimer, expect, gotoMobile, test } from "../fixtures";
import { recordFinding } from "../helpers/findings";

const intersects = (a: DOMRect, b: DOMRect) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

test("contact submit is reachable in landscape", async ({ page }, testInfo) => {
  await gotoMobile(page, "/contact");
  const submit = page.locator('button[type="submit"]').first();
  await submit.scrollIntoViewIfNeeded();

  const result = await page.evaluate(() => {
    const button = document.querySelector<HTMLElement>('button[type="submit"]');
    const banner = document.querySelector<HTMLElement>('[class*="bottom-6"]');
    const whatsapp = document.querySelector<HTMLElement>(
      '[class*="left-6"][class*="bottom-6"] button',
    );
    if (!button) return null;
    const rect = button.getBoundingClientRect();
    return {
      viewport: { width: innerWidth, height: innerHeight },
      submit: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
      coveredByDisclaimer: banner ? intersects(rect, banner.getBoundingClientRect()) : false,
      coveredByWhatsApp: whatsapp ? intersects(rect, whatsapp.getBoundingClientRect()) : false,
      submitInViewport: rect.top >= 0 && rect.bottom <= innerHeight,
    };
    function intersects(a: DOMRect, b: DOMRect) {
      return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    }
  });

  expect(result).not.toBeNull();
  recordFinding(`landscape-contact-${testInfo.project.name}`, result);
});

test("careers dialog fits in landscape", async ({ page }, testInfo) => {
  await gotoMobile(page, "/careers");
  await dismissDisclaimer(page);
  await page
    .getByRole("button", { name: /^apply$/i })
    .first()
    .click();
  const dialog = page.locator('[role="dialog"]').first();
  await expect(dialog).toBeVisible();

  const result = await dialog.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const footer = element.querySelector("button[type=submit], button:last-of-type");
    const footerRect = footer?.getBoundingClientRect();
    return {
      viewport: { width: innerWidth, height: innerHeight },
      dialog: { top: rect.top, bottom: rect.bottom, height: rect.height },
      dialogExceedsViewport: rect.bottom > innerHeight + 1 || rect.top < -1,
      footerVisible: footerRect ? footerRect.top >= 0 && footerRect.bottom <= innerHeight : null,
    };
  });

  recordFinding(`landscape-dialog-${testInfo.project.name}`, result);
});
