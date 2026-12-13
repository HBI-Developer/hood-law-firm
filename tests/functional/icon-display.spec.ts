import { dismissDisclaimer, expect, test } from "../fixtures";

const FLAG_PLACEHOLDER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="225" height="150"><rect width="225" height="150" fill="#00843d"/></svg>';

test("WhatsApp icon keeps its intrinsic aspect ratio", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-loading-overlay]")).toBeHidden({ timeout: 20_000 });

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

test("header logo renders at a nonzero size in both languages", async ({ page }) => {
  for (const path of ["/en", "/ar"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });

    const logo = page.locator("header img[alt='Hood bin Adel Logo']");
    await expect(logo).toBeVisible();

    const box = await logo.boundingBox();
    if (!box) throw new Error(`logo has no bounding box on ${path}`);
    expect(box.width).toBeGreaterThan(100);
    expect(box.height).toBeGreaterThan(20);

    const naturalWidth = await logo.evaluate(
      (element) => (element as HTMLImageElement).naturalWidth,
    );
    expect(naturalWidth).toBeGreaterThan(0);
  }
});

test("WhatsApp QR code reserves its space before the image loads", async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("https://api.qrserver.com/**", async (route) => {
    await gate;
    await route.continue();
  });

  await page.goto("/en", { waitUntil: "domcontentloaded" });
  // The initial loading overlay intercepts pointer events until it lifts.
  await expect(page.locator("[data-loading-overlay]")).toBeHidden({ timeout: 20_000 });
  // The disclaimer stacks above the WhatsApp button by design (see
  // phone-usage.spec.ts); a real user dismisses it before tapping WhatsApp.
  await dismissDisclaimer(page);
  await page.locator("button[aria-label*='WhatsApp']").first().click();

  const qr = page.locator("[data-testid='whatsapp-qr-image']");
  // Let the dialog's 300ms zoom-in finish so rects reflect layout, not animation.
  await page.waitForTimeout(400);
  await expect(qr).toBeAttached();

  // While generation is gated, the loading indicator is shown instead of a
  // blank box.
  await expect(page.locator("[data-testid='whatsapp-qr-loading']")).toBeVisible();
  await expect(page.getByText(/Generating QR code/)).toBeVisible();

  const measure = () =>
    qr.evaluate((element) => {
      const rect = element.getBoundingClientRect(),
        textarea = document.querySelector("textarea");
      return {
        width: rect.width,
        height: rect.height,
        textareaY: textarea?.getBoundingClientRect().y,
      };
    });

  const before = await measure();
  expect(before.width).toBeGreaterThan(100);
  expect(before.height).toBeGreaterThan(100);

  release();
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>("[data-testid='whatsapp-qr-image']");
    return image !== null && image.naturalWidth > 0;
  });
  await expect(qr).toHaveAttribute("alt", "WhatsApp QR Code");
  await expect(page.locator("[data-testid='whatsapp-qr-loading']")).toBeHidden();

  const after = await measure();
  expect(after.textareaY).toBeDefined();
  expect(Math.abs((after.textareaY ?? 0) - (before.textareaY ?? 0))).toBeLessThan(2);
});

test("WhatsApp QR code shows error and retry when generation fails", async ({ page }) => {
  await page.route("https://api.qrserver.com/**", (route) => route.abort());

  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-loading-overlay]")).toBeHidden({ timeout: 20_000 });
  // The disclaimer stacks above the WhatsApp button by design (see
  // phone-usage.spec.ts); a real user dismisses it before tapping WhatsApp.
  await dismissDisclaimer(page);
  await page.locator("button[aria-label*='WhatsApp']").first().click();

  await expect(page.locator("[data-testid='whatsapp-qr-error']")).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText(/Could not load the QR code/)).toBeVisible();

  await page.getByRole("button", { name: "Try again" }).click();

  // The retry re-attempts the request (loading, then the error again while
  // the route keeps aborting).
  await expect(page.locator("[data-testid='whatsapp-qr-error']")).toBeVisible({
    timeout: 15_000,
  });
});

test("WhatsApp message clears after sending", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-loading-overlay]")).toBeHidden({ timeout: 20_000 });
  await dismissDisclaimer(page);

  const openWidget = async () => {
    await page.locator("button[aria-label*='WhatsApp']").first().click();
    await expect(page.getByPlaceholder(/Type your message/i)).toBeVisible();
  };

  await openWidget();
  await page.getByPlaceholder(/Type your message/i).fill("Hello, I need legal advice.");

  const popupPromise = page.waitForEvent("popup");
  await page.getByRole("button", { name: /start chatting/i }).click();
  const popup = await popupPromise;
  await popup.close();

  await openWidget();
  await expect(page.getByPlaceholder(/Type your message/i)).toHaveValue("");
});

test("WhatsApp message is kept when the popup is blocked", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-loading-overlay]")).toBeHidden({ timeout: 20_000 });
  await dismissDisclaimer(page);

  await page.locator("button[aria-label*='WhatsApp']").first().click();
  await expect(page.getByPlaceholder(/Type your message/i)).toBeVisible();
  await page.getByPlaceholder(/Type your message/i).fill("Hello, I need legal advice.");

  // Simulate a blocked popup: window.open returns null, so the typed
  // message must survive instead of being cleared as if sent.
  await page.evaluate(() => {
    window.open = () => null;
  });
  await page.getByRole("button", { name: /start chatting/i }).click();

  await page.locator("button[aria-label*='WhatsApp']").first().click();
  await expect(page.getByPlaceholder(/Type your message/i)).toBeVisible();
  await expect(page.getByPlaceholder(/Type your message/i)).toHaveValue(
    "Hello, I need legal advice.",
  );
});

// object-cover is deliberate: uniform card fill across the team profile
// cards (see tests/mobile/phone-usage.spec.ts "team images use object-cover").
test("team member photo fills its card with object-cover", async ({ page }) => {
  await page.goto("/en/about", { waitUntil: "domcontentloaded" });

  const photo = page.locator(".embla__slide img").first();
  await expect(photo).toBeAttached();

  const fit = await photo.evaluate((element) => getComputedStyle(element).objectFit);
  expect(fit).toBe("cover");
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
