import { dismissDisclaimer, expect, gotoLocalized, test } from "../fixtures";

test.describe("Home page widgets", () => {
  test("hero, stats, awards and testimonials render localized content", async ({ page }) => {
    await gotoLocalized(page, "/");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const text = (await page.locator("main").textContent()) ?? "";
    expect(text).toMatch(/awards|recognitions/i);
    expect(text).toMatch(/testimonial|client/i);
  });

  test("introductory video opens and closes", async ({ page }) => {
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await page.getByRole("button", { name: /watch the introductory video/i }).click();
    // Browsers with H.264 play the direct stream (video + seek slider);
    // codec-less ones (Playwright's Chromium) go straight to the Drive embed.
    const media = page.locator("video").or(page.getByTitle(/introductory video/i));
    await expect(media.first()).toBeVisible();

    if (
      await page
        .locator("video")
        .isVisible()
        .catch(() => false)
    ) {
      await expect(page.getByRole("slider", { name: /seek/i })).toBeVisible();
    }

    await page.getByRole("button", { name: /close video/i }).click();
    await expect(media.first()).toBeHidden();
  });

  test("introductory video falls back to the Drive embed when archive.org fails", async ({
    page,
  }) => {
    // Playwright's Chromium cannot decode H.264, so stub the codec probe to
    // enter the direct-stream path, then kill every archive.org request. The
    // player must walk archive direct -> Drive direct -> Drive embed.
    await page.addInitScript(() => {
      const original = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function (this: HTMLMediaElement, type: string) {
        return type.includes("mp4") ? "probably" : original.call(this, type);
      };
    });
    await page.route("**/*archive.org/**", (route) => route.abort());

    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await page.getByRole("button", { name: /watch the introductory video/i }).click();

    const embed = page.getByTitle(/introductory video/i);
    await expect(embed).toBeVisible({ timeout: 15_000 });
    await expect(embed).toHaveAttribute("src", /drive\.google\.com\/file\//);
    await expect(page.locator("video")).toHaveCount(0);

    await page.getByRole("button", { name: /close video/i }).click();
    await expect(embed).toBeHidden();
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
