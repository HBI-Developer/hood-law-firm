import { dismissDisclaimer, expect, gotoLocalized, test, waitForAppReady } from "../fixtures";
import { mockSubmission } from "../helpers/mocks";

const VALID_PHONE = "+971501234567";

async function fillIdentityFields(page: import("@playwright/test").Page) {
  await page.getByLabel("First Name").fill("John");
  await page.getByLabel("Last Name").fill("Doe");
  await page.getByLabel(/^Email/).fill("john@example.com");

  // PhoneInput reformats on keystrokes, so set the value through the native
  // setter and emit an input event instead of using fill/type.
  await page.evaluate((phone) => {
    const input = document.querySelector<HTMLInputElement>("input[name=phone]");
    if (!input) throw new Error("phone input missing");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, phone);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, VALID_PHONE);
}

test.describe("Form integrations", () => {
  test("contact form submits and resets on success", async ({ page }) => {
    await mockSubmission(page, { status: "success" });
    await gotoLocalized(page, "/contact");

    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Hello, I need legal advice about a contract.");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByText("Successfully Sent")).toBeVisible();
    await expect(page.getByLabel("First Name")).toHaveValue("");
  });

  test("contact form surfaces server field errors", async ({ page }) => {
    await mockSubmission(
      page,
      { status: "validation_failed", errors: { email: ["invalid_email"] } },
      400,
    );
    await gotoLocalized(page, "/contact");

    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Hello, I need legal advice about a contract.");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByLabel(/^Email/)).toHaveAttribute("aria-describedby", /.+/, {
      timeout: 15_000,
    });
  });

  test("contact form shows error toast on server failure", async ({ page }) => {
    await mockSubmission(page, { status: "server_error" }, 500);
    await gotoLocalized(page, "/contact");

    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Hello, I need legal advice about a contract.");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByText("An Error Occurred", { exact: true })).toBeVisible({
      timeout: 15_000,
    });
  });

  test("contact form blocks invalid client-side input", async ({ page }) => {
    await gotoLocalized(page, "/contact");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByLabel("First Name")).toHaveAttribute("aria-describedby", /.+/);
    await expect(page.getByLabel("Type of Service")).toBeVisible();
  });

  test("careers application submits on success", async ({ page }) => {
    await mockSubmission(page, { status: "success" });
    await gotoLocalized(page, "/careers");
    await dismissDisclaimer(page);

    await page
      .getByRole("button", { name: /apply|view details|details/i })
      .first()
      .click();
    await expect(page.getByText("Job Application Form")).toBeHidden();
    await page.getByRole("button", { name: /apply/i }).last().click();
    await expect(page.getByText("Job Application Form")).toBeVisible();
    await expect(page.getByLabel("First Name")).toBeVisible();

    await fillIdentityFields(page);
    await page.getByRole("button", { name: /submit application/i }).click();

    await expect(page.getByText(/application has been received|تم استلام طلبك/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test("deep link to an unknown article renders the 404 view", async ({ page }) => {
    await page.goto("/en/article/does-not-exist");
    await expect(page.locator("body")).toContainText(/404|not found/i);
    await waitForAppReady(page);
  });
});
