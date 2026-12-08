import type { Page } from "@playwright/test";
import { dismissDisclaimer, expect, gotoLocalized, test, waitForAppReady } from "../fixtures";
import { recordFinding } from "../helpers/findings";
import { collectBrowserErrors } from "../helpers/gremlins";
import { mockSubmission } from "../helpers/mocks";

const VALID_PHONE = "+971501234567";

async function fillIdentityFields(page: Page, firstName = "John") {
  await page.getByLabel("First Name").fill(firstName);
  await page.getByLabel("Last Name").fill("Doe");
  await page.getByLabel(/^Email/).fill("john@example.com");
  await page.evaluate((phone) => {
    const input = document.querySelector<HTMLInputElement>("input[name=phone]");
    if (!input) throw new Error("phone input missing");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, phone);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, VALID_PHONE);
}

test.describe("Resilience under asset and input failures", () => {
  test("page stays usable when all imagery fails to load", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    // Abort image requests only. Matching by URL extension alone would also
    // kill Vite's `icon.svg?import` script module in dev and block hydration
    // entirely — a harness artifact, not app behavior.
    await page.route(/\.(png|jpe?g|webp|gif|avif|svg)(\?|$)/i, (route) => {
      if (route.request().resourceType() === "image") return route.abort();
      return route.continue();
    });

    await page.goto("/en", { waitUntil: "domcontentloaded" });
    let overlayStuck = false;
    try {
      await waitForAppReady(page, 12_000);
    } catch {
      overlayStuck = true;
      recordFinding("edge-aborted-images-overlay-stuck", { route: "/en", overlayStuck });
    }

    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();
    expect(overlayStuck, "loading overlay must lift within the hard cap").toBe(false);
    expect(errors.pageErrors, "uncaught errors with aborted imagery").toEqual([]);
  });

  test("double submit does not crash or duplicate success feedback", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await mockSubmission(page, { status: "success" });
    await gotoLocalized(page, "/contact");
    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Double submit check.");

    const submit = page.getByRole("button", { name: /submit/i });
    await submit.dblclick().catch(async () => {
      await submit.click();
      await submit.click().catch(() => {});
    });

    await expect(page.getByText("Successfully Sent")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Successfully Sent")).toHaveCount(1);
    expect(errors.pageErrors, "uncaught errors on double submit").toEqual([]);
  });

  test("oversized input is rejected with a field error, not a crash", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await mockSubmission(
      page,
      { status: "validation_failed", errors: { firstName: ["too_long_name"] } },
      400,
    );
    await gotoLocalized(page, "/contact");
    await fillIdentityFields(page, "A".repeat(300));
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Oversized input check.");

    await page.getByRole("button", { name: /submit/i }).click();
    await expect(page.getByLabel("First Name")).toHaveAttribute("aria-describedby", /.+/, {
      timeout: 15_000,
    });
    expect(errors.pageErrors, "uncaught errors on oversized input").toEqual([]);
  });

  test("unknown locale never returns a server error or blank page", async ({ page }, testInfo) => {
    const response = await page.goto("/xx/blog", { waitUntil: "load" });
    const status = response?.status() ?? 0;
    testInfo.annotations.push({
      type: "unknown-locale",
      description: `status=${status} url=${page.url()}`,
    });
    expect(status, "unknown locale returned a 5xx").toBeLessThan(500);
    const text = (await page.locator("body").textContent())?.trim() ?? "";
    expect(text.length, "unknown locale rendered a blank body").toBeGreaterThan(0);
  });

  test("careers dialog survives rapid open and close", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await gotoLocalized(page, "/careers");
    await dismissDisclaimer(page);

    const trigger = page.getByRole("button", { name: /view details|details|apply/i }).first();
    await trigger.click();
    await page.keyboard.press("Escape");
    await trigger.click();
    await page.keyboard.press("Escape");

    await expect(page.locator("main")).toBeVisible();
    await expect(errors.pageErrors).toEqual([]);
  });
});
