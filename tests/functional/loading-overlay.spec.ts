import { expect, test } from "../fixtures";

// Dev-server cold starts compile modules on demand; run these sequentially.
test.describe.configure({ mode: "serial" });
test.setTimeout(60_000);

const OVERLAY_TIMEOUT = 20_000;
const visibleOverlay = (page: import("@playwright/test").Page) =>
  page.locator("[data-loading-overlay]");

test("overlay clears when a third-party image stalls", async ({ page }) => {
  await page.route(/https?:\/\/(images|plus)\.unsplash\.com\//, async () => {
    // Simulate a CDN that accepts the connection but never delivers a byte.
    await new Promise(() => {});
  });

  await page.goto("/en", { waitUntil: "domcontentloaded" });

  await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe(
    "visible",
  );
});

test("overlay clears after client-side navigation", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });

  await page
    .getByRole("link", { name: /about us/i })
    .first()
    .click();

  await expect(page).toHaveURL(/\/en\/about/);
  await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });
});

type OverlaySample = { url: string; opacity: string | null };

async function recordOverlay(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    const w = window as Window & { overlaySamples?: OverlaySample[]; overlayTimer?: number };

    w.overlaySamples = [];
    // Poll the *computed* opacity: the overlay fades via Tailwind classes
    // (opacity-0/opacity-100 + transition), so inline-style sampling sees
    // nothing and mutation sampling misses the animated intermediate values.
    const sample = () => {
      const element = document.querySelector("[data-loading-overlay]") as HTMLElement | null;
      w.overlaySamples?.push({
        url: location.pathname,
        opacity: element ? getComputedStyle(element).opacity : null,
      });
    };

    sample();
    w.overlayTimer = window.setInterval(sample, 25);
  });
}

async function assertNoFlicker(page: import("@playwright/test").Page, originUrl: string) {
  const samples = await page.evaluate(
    () => (window as Window & { overlaySamples?: OverlaySample[] }).overlaySamples ?? [],
  );
  let wasVisible = false,
    hiddenAfterVisible = false;

  for (const sample of samples) {
    if (sample.url !== originUrl || sample.opacity === null) continue;

    const opacity = Number.parseFloat(sample.opacity);
    if (opacity > 0.5) {
      if (hiddenAfterVisible) throw new Error(`overlay reappeared on ${originUrl}`);
      wasVisible = true;
    }
    if (opacity < 0.05 && wasVisible) hiddenAfterVisible = true;
  }
}

for (const [label, reload] of [
  ["cold load", false],
  ["cached reload", true],
] as const) {
  test(`overlay has no hide/show flicker during navigation (${label})`, async ({ page }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    if (reload) await page.reload({ waitUntil: "domcontentloaded" });
    await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });

    await recordOverlay(page);
    await page
      .getByRole("link", { name: /about us/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/en\/about/);
    await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });

    await assertNoFlicker(page, "/en");
  });
}

test("a later link click supersedes a pending navigation", async ({ page }) => {
  await page.goto("/en", { waitUntil: "domcontentloaded" });
  await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });

  await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll("a")) as HTMLAnchorElement[];
    links.find((link) => link.getAttribute("href") === "/en/about")?.click();
    links.find((link) => link.getAttribute("href") === "/en/contact")?.click();
  });

  await expect(page).toHaveURL(/\/en\/contact$/);
  await expect(visibleOverlay(page)).toBeHidden({ timeout: OVERLAY_TIMEOUT });
  // Give the first link's old 300 ms timer a chance to fire if it was not cleared.
  await page.waitForTimeout(600);
  await expect(page).toHaveURL(/\/en\/contact$/);
});
