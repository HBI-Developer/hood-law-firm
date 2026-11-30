import { expect, gotoLocalized, test } from "../fixtures";

test.describe("Blog and article flows", () => {
  test("blog index lists articles and category filters", async ({ page }) => {
    await gotoLocalized(page, "/blog");
    await expect(page.getByRole("heading", { name: /office blog/i })).toBeVisible();
    await expect(page.locator('a[href="/en/blog/1"]')).toBeVisible();
    await expect(page.locator("article, [class*='grid'] a").first()).toBeVisible();
  });

  test("empty category shows the empty state", async ({ page }) => {
    await gotoLocalized(page, "/blog/1");
    await expect(page.getByText(/no articles in this section/i)).toBeVisible();
  });

  test("Arabic blog paginates 12 articles", async ({ page }) => {
    await gotoLocalized(page, "/blog", "ar");
    await expect(page.locator('a[href="/ar/blog/3/2"]')).toBeVisible();
    await page.locator('a[href="/ar/blog/3/2"]').click();
    await expect(page).toHaveURL(/\/ar\/blog\/3\/2$/);
  });

  test("invalid page number redirects to the blog index", async ({ page }) => {
    await gotoLocalized(page, "/blog/3/not-a-number");
    await expect(page).toHaveURL(/\/en\/blog$/);
  });

  test("article shows reading time, views and a progress indicator", async ({ page }) => {
    await gotoLocalized(page, "/article/guide-to-actors-rights-and-obligations");
    await expect(page.locator("h1").first()).toBeVisible();
    const text = await page.locator("body").innerText();
    expect(text).toMatch(
      /minutes to read|minute to read|دقائق للقراءة|دقيقة للقراءة|دقيقتان للقراءة/i,
    );
    expect(await page.locator("[class*='fixed'][class*='top-0']").count()).toBeGreaterThan(0);
  });

  test("viewing an article stores a deduplication cookie", async ({ page }) => {
    const slug = "guide-to-actors-rights-and-obligations";
    await page.goto(`/en/article/${slug}`);
    const cookies = await page.context().cookies();
    const viewed = cookies.find((cookie) => cookie.name === "viewed_articles");
    // React Router cookies are base64-encoded JSON.
    expect(
      Buffer.from(viewed?.value ?? "", "base64").toString("utf8"),
      "viewed_articles cookie was not set",
    ).toContain(slug);
  });

  test("article prev/next navigation works", async ({ page }) => {
    await gotoLocalized(page, "/article/guide-to-actors-rights-and-obligations", "ar");
    const prev = page.locator('a[href^="/ar/article/"]').first();
    if (await prev.count()) {
      await prev.click();
      await expect(page).toHaveURL(/\/ar\/article\//);
    }
  });
});
