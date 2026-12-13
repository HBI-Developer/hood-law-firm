import { dismissDisclaimer, expect, gotoLocalized, test } from "../fixtures";

async function openApplication(page: import("@playwright/test").Page) {
  await gotoLocalized(page, "/careers");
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
}

test.describe("Careers", () => {
  test("invalid page redirects to the careers index", async ({ page }) => {
    await gotoLocalized(page, "/careers/not-a-number");
    await expect(page).toHaveURL(/\/en\/careers$/);
  });

  test("out-of-range page redirects to the careers index", async ({ page }) => {
    await gotoLocalized(page, "/careers/5");
    await expect(page).toHaveURL(/\/en\/careers$/);
  });

  test("job list and detail dialog work", async ({ page }) => {
    await gotoLocalized(page, "/careers");
    await dismissDisclaimer(page);
    await expect(page.getByRole("button", { name: /^apply$/i }).first()).toBeVisible();
    await page
      .getByRole("button", { name: /^apply$/i })
      .first()
      .click();
    const text = (await page.locator("body").textContent()) ?? "";
    expect(text).toMatch(/job description|full time|deadline/i);
  });

  test("rejects a non-PDF resume", async ({ page }) => {
    await openApplication(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: "cv.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not a pdf"),
    });
    await expect(page.getByText(/invalid file type/i)).toBeVisible();
  });

  test("rejects a PDF larger than 5 MB", async ({ page }) => {
    await openApplication(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: "big.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(5 * 1024 * 1024)]),
    });
    await expect(page.getByText(/file size exceeds/i)).toBeVisible();
  });

  test("accepts a valid PDF and shows its file name", async ({ page }) => {
    await openApplication(page);
    await page.locator('input[type="file"]').setInputFiles({
      name: "cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF"),
    });
    await expect(page.getByText("cv.pdf")).toBeVisible();
  });
});
