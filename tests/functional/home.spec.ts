import { dismissDisclaimer, expect, gotoLocalized, test } from "../fixtures";

test.describe("Home page widgets", () => {
  test("hero, stats, awards and testimonials render localized content", async ({ page }) => {
    await gotoLocalized(page, "/");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const text = await page.locator("main").innerText();
    expect(text).toMatch(/awards|recognitions/i);
    expect(text).toMatch(/testimonial|client/i);
  });

  test("introductory video opens and closes", async ({ page }) => {
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await page.getByRole("button", { name: /watch the introductory video/i }).click();
    await expect(page.locator("video")).toBeVisible();
    await page.locator('[class*="z-20"] button').last().click();
    await expect(page.locator("video")).toBeHidden();
  });

  test("map iframe loads only after activation", async ({ page }) => {
    await gotoLocalized(page, "/");
    await expect(page.locator("iframe")).toHaveCount(0);
    await page.getByRole("button", { name: /activate map/i }).click();
    await expect(page.locator("iframe")).toHaveCount(1);
  });

  test("disclaimer can be dismissed and stays closed on navigation", async ({ page }) => {
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await gotoLocalized(page, "/about");
    const banner = page.locator('[class*="bottom-6"]').filter({ hasText: /disclaimer/i });
    await expect(banner).toHaveCount(0);
  });

  test("WhatsApp widget opens a chat dialog", async ({ page }) => {
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await page.locator('[class*="left-6"][class*="bottom-6"] button').first().click();
    await expect(page.getByText("Contact Us on WhatsApp").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /start chatting/i })).toBeVisible();
  });
});
