import type { Page } from "@playwright/test";
import { expect, gotoLocalized, test, waitForAppReady } from "../fixtures";
import { collectBrowserErrors } from "../helpers/gremlins";
import { mockSubmission } from "../helpers/mocks";
import { clearThrottling, setOffline } from "../helpers/throttle";

const VALID_PHONE = "+971501234567";

async function fillIdentityFields(page: Page) {
  await page.getByLabel("First Name").fill("John");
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

test.describe("Offline / exceptional network conditions", () => {
  test("survives offline navigation and recovers when back online", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await gotoLocalized(page, "/");

    await setOffline(page, true);
    let navigationError: string | undefined;
    try {
      await page.goto("/en/blog", { waitUntil: "load", timeout: 15_000 });
    } catch (error) {
      navigationError = error instanceof Error ? error.message : String(error);
    }
    // Offline navigation must fail (browser-level), never hang or crash the app shell.
    expect(navigationError, "offline navigation should surface a load failure").toBeTruthy();

    await setOffline(page, false);
    await gotoLocalized(page, "/blog");
    await expect(page.locator("main")).toBeVisible();
    // PageErrors from the browser's own offline error document (the mock
    // init script touches sessionStorage there) are harness noise, not app faults.
    const appErrors = errors.pageErrors.filter(
      (message) => !/sessionStorage.*Access is denied/i.test(message),
    );
    expect(appErrors, "uncaught app errors across offline excursion").toEqual([]);
  });

  test("contact form retains input while offline and submits after reconnect", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await gotoLocalized(page, "/contact");
    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Offline recovery check message.");

    await setOffline(page, true);
    const submit = page.getByRole("button", { name: /submit/i });
    await expect(submit, "submit must be disabled while offline").toBeDisabled();

    // Input must survive the offline excursion untouched.
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByLabel("First Name")).toHaveValue("John");
    await expect(page.getByLabel("Message")).toHaveValue("Offline recovery check message.");
    expect(errors.pageErrors, "uncaught errors while offline").toEqual([]);

    await setOffline(page, false);
    await expect(submit).toBeEnabled();
    await mockSubmission(page, { status: "success" });
    await submit.click();
    await expect(page.getByText("Successfully Sent")).toBeVisible({ timeout: 15_000 });
  });

  test("mid-flight connection drop shows route boundary, draft survives reload", async ({
    page,
  }) => {
    const errors = collectBrowserErrors(page);
    let abortPosts = true;
    await page.route(/\/\w\w\/(contact|careers)(\/\d+)?(\.data)?$/, async (route) => {
      if (route.request().method() === "POST" && abortPosts) return route.abort();
      return route.continue();
    });

    await gotoLocalized(page, "/contact");
    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Draft recovery check.");
    await page.waitForTimeout(600); // let the debounced draft write land

    await page.getByRole("button", { name: /submit/i }).click();

    // Route boundary inside the untouched layout: header nav still present,
    // no full-app 500 takeover.
    await expect(page.getByRole("navigation").first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /unable to fetch/i })).toBeVisible({
      timeout: 15_000,
    });

    abortPosts = false;
    await page.reload({ waitUntil: "load" });
    await waitForAppReady(page);
    await expect(page.getByLabel("First Name")).toHaveValue("John");
    await expect(page.getByLabel("Message")).toHaveValue("Draft recovery check.");
    expect(errors.pageErrors, "uncaught errors on mid-flight drop").toEqual([]);
  });

  test.afterEach(async ({ page }) => {
    await setOffline(page, false).catch(() => {});
    await clearThrottling(page).catch(() => {});
  });
});

test.describe("History navigation", () => {
  test("back and forward preserve rendered pages", async ({ page }) => {
    await gotoLocalized(page, "/");
    await gotoLocalized(page, "/blog");
    await expect(page).toHaveURL(/\/en\/blog/);

    await page.goBack();
    await waitForAppReady(page);
    await expect(page).toHaveURL(/\/en\/?$/);
    await expect(page.locator("main")).toBeVisible();

    await page.goForward();
    await waitForAppReady(page);
    await expect(page).toHaveURL(/\/en\/blog/);
    await expect(page.locator("main")).toBeVisible();
  });
});
