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

/** Draft keys persisted by useFormDraft for the given storage key prefix. */
async function draftKeys(page: import("@playwright/test").Page, prefix: string) {
  return page.evaluate(
    (p) => Object.keys(sessionStorage).filter((key) => key.startsWith(p)),
    prefix,
  );
}

test.describe("Form integrations", () => {
  test("contact form submits and resets on success", async ({ page }) => {
    await mockSubmission(page, { status: "success" });
    await gotoLocalized(page, "/contact");

    await fillIdentityFields(page);
    const subject = page.getByLabel("Type of Service"),
      subjectValues = await subject.evaluate((element) =>
        Array.from((element as HTMLSelectElement).options).map((option) => option.value),
      );
    expect(subjectValues.length).toBeGreaterThan(0);
    // Pick a non-default option when available so the reset back to the
    // first option is observable.
    await subject.selectOption(subjectValues[1] ?? subjectValues[0]);
    await page.getByLabel("Message").fill("Hello, I need legal advice about a contract.");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByText("Successfully Sent")).toBeVisible();
    await expect(page.getByLabel("First Name")).toHaveValue("");
    await expect(page.getByLabel("Last Name")).toHaveValue("");
    await expect(page.getByLabel(/^Email/)).toHaveValue("");
    // PhoneInput's cleared state is the bare calling code (country pinned
    // to AE by fixtures) with no national number remaining.
    await expect(page.locator("input[name='phone']")).toHaveValue(/^\+971$/);
    await expect(page.getByLabel("Message")).toHaveValue("");
    await expect(subject).toHaveValue(subjectValues[0]);
    await expect(subject).not.toHaveAttribute("aria-describedby", /.+/);

    // Wait out the 300ms draft debounce: a successful submit must not
    // resurrect the submitted values into sessionStorage afterwards.
    await page.waitForTimeout(400);
    expect(await draftKeys(page, "draft:contact-form:")).toEqual([]);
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
    await mockSubmission(
      page,
      { status: "email_error", code: "email_unavailable", message: "Email delivery failed" },
      503,
    );
    await gotoLocalized(page, "/contact");

    await fillIdentityFields(page);
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Hello, I need legal advice about a contract.");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByText("An Error Occurred", { exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/email service is temporarily unavailable/i)).toBeVisible();
  });

  test("contact form blocks invalid client-side input", async ({ page }) => {
    await gotoLocalized(page, "/contact");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByLabel("First Name")).toHaveAttribute("aria-describedby", /.+/);
    await expect(page.getByLabel("Type of Service")).toBeVisible();
  });

  test("contact form rejects a whitespace-only name", async ({ page }) => {
    await mockSubmission(page, { status: "success" });
    await gotoLocalized(page, "/contact");

    await fillIdentityFields(page);
    await page.getByLabel("First Name").fill("  ");
    await page.getByLabel("Type of Service").selectOption({ index: 0 });
    await page.getByLabel("Message").fill("Hello, I need legal advice about a contract.");
    await page.getByRole("button", { name: /submit/i }).click();

    await expect(page.getByLabel("First Name")).toHaveAttribute("aria-describedby", /.+/);
    await expect(page.getByText("Successfully Sent")).toBeHidden();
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
    await page.locator("textarea").fill("Cover letter text for the application.");
    await page.locator("input[type='file']").setInputFiles({
      name: "cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%integration-test"),
    });
    await expect(page.getByText("cv.pdf")).toBeVisible();
    await page.getByRole("button", { name: /submit application/i }).click();

    await expect(page.getByText(/application has been received|تم استلام طلبك/i)).toBeVisible({
      timeout: 15_000,
    });

    // Close the success screen and reopen the application: every field,
    // including the resume selection, must be cleared.
    await page.getByRole("button", { name: "Close", exact: true }).last().click();
    await page
      .getByRole("button", { name: /apply|view details|details/i })
      .first()
      .click();
    await page.getByRole("button", { name: /apply/i }).last().click();
    await expect(page.getByLabel("First Name")).toBeVisible();

    await expect(page.getByLabel("First Name")).toHaveValue("");
    await expect(page.getByLabel("Last Name")).toHaveValue("");
    await expect(page.getByLabel(/^Email/)).toHaveValue("");
    // PhoneInput's cleared state is the bare calling code (country pinned
    // to AE by fixtures) with no national number remaining.
    await expect(page.locator("input[name='phone']")).toHaveValue(/^\+971$/);
    await expect(page.locator("textarea")).toHaveValue("");
    await expect(page.getByText("cv.pdf")).toBeHidden();
    await expect(page.getByLabel("First Name")).not.toHaveAttribute("aria-describedby", /.+/);
    await expect(page.getByLabel("Last Name")).not.toHaveAttribute("aria-describedby", /.+/);
    await expect(page.getByLabel(/^Email/)).not.toHaveAttribute("aria-describedby", /.+/);

    // Wait out the 300ms draft debounce: reopening must stay clean and the
    // submitted draft must not be resurrected into sessionStorage.
    await page.waitForTimeout(400);
    expect(await draftKeys(page, "draft:careers-form:")).toEqual([]);
  });

  test("deep link to an unknown article renders the 404 view", async ({ page }) => {
    await page.goto("/en/article/does-not-exist");
    await expect(page.locator("body")).toContainText(/404|not found/i);
    await waitForAppReady(page);
  });
});
