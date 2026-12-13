import { dismissDisclaimer, expect, gotoMobile, test } from "../fixtures";
import { recordFinding } from "../helpers/findings";
import { mockSubmission } from "../helpers/mocks";

test("contact form works with a shrunken virtual-keyboard viewport", async ({ page }, testInfo) => {
  await mockSubmission(page, { status: "success" });
  await gotoMobile(page, "/contact");
  await dismissDisclaimer(page);

  await page.getByLabel("First Name").fill("John");
  await page.getByLabel("Last Name").fill("Doe");
  await page.getByLabel(/^Email/).fill("john@example.com");
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>("input[name=phone]");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, "+971501234567");
    input?.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByLabel("Type of Service").selectOption({ index: 0 });
  await page.getByLabel("Message").fill("A short consultation request for mobile testing.");

  const before = page.viewportSize();
  expect(before, "page viewport must be configured").not.toBeNull();
  if (!before) throw new Error("page viewport is not configured");
  await page.setViewportSize({ width: before.width, height: Math.round(before.height * 0.6) });
  await page.getByRole("button", { name: /submit/i }).scrollIntoViewIfNeeded();
  const reachable = await page.locator('button[type="submit"]').first().isVisible();

  await page.getByRole("button", { name: /submit/i }).click();
  await expect(page.getByText("Successfully Sent")).toBeVisible({ timeout: 15_000 });
  recordFinding(`keyboard-contact-${testInfo.project.name}`, {
    reachable,
    before,
    after: page.viewportSize(),
  });
});

test("careers PDF upload works on a phone", async ({ page }, testInfo) => {
  await gotoMobile(page, "/careers");
  await dismissDisclaimer(page);
  await page
    .getByRole("button", { name: /^apply$/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^apply$/i })
    .last()
    .click();
  await expect(page.getByText("Job Application Form")).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF"),
  });
  await expect(page.getByText("cv.pdf")).toBeVisible();
  recordFinding(`upload-careers-${testInfo.project.name}`, { ok: true });
});
