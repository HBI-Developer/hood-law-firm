import { expect, test } from "../fixtures";

const FLAG_PLACEHOLDER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="225" height="150"><rect width="225" height="150" fill="#00843d"/></svg>';

test("WhatsApp icon keeps its intrinsic aspect ratio", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });

  const svg = page.locator("button[aria-label*='WhatsApp'] svg").first();
  await expect(svg).toBeVisible();

  const shape = await svg.evaluate((element) => {
    const viewBox = (element.getAttribute("viewBox") || "").split(/[\s,]+/).map(Number),
      rect = element.getBoundingClientRect();

    return { viewBoxRatio: viewBox[2] / viewBox[3], renderedRatio: rect.width / rect.height };
  });

  expect(shape.viewBoxRatio).toBeGreaterThan(0.98);
  expect(shape.viewBoxRatio).toBeLessThan(1.02);
  expect(shape.renderedRatio).toBeGreaterThan(0.98);
  expect(shape.renderedRatio).toBeLessThan(1.02);
});

test("phone country flag stays at input scale", async ({ page }) => {
  await page.route(/country-flag-icons.*\.svg/, (route) =>
    route.fulfill({ status: 200, contentType: "image/svg+xml", body: FLAG_PLACEHOLDER }),
  );

  await page.goto("/en/contact", { waitUntil: "domcontentloaded" });

  const flag = page.locator(".PhoneInputCountryIconImg");
  await expect(flag).toBeVisible();

  const size = await flag.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return { width: rect.width, height: rect.height };
  });

  expect(size.width).toBeLessThan(40);
  expect(size.height).toBeLessThan(28);
  expect(size.width / size.height).toBeCloseTo(1.5, 1);
});
