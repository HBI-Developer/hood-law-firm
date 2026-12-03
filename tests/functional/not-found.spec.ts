import { expect, test } from "../fixtures";

test.describe("Missing content", () => {
  for (const path of ["/en/legal/no-such-document", "/en/service/no-such-service"]) {
    test(`${path} returns a 404`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
    });
  }
});
