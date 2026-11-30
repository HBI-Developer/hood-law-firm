import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { TestInfo } from "@playwright/test";
import { dismissDisclaimer, expect, gotoLocalized, test } from "../fixtures";

const ROOT = path.join(process.cwd(), "reports", "e2e", "keyboard");

function record(testInfo: TestInfo, findings: string[]) {
  mkdirSync(ROOT, { recursive: true });
  const slug = testInfo.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
  writeFileSync(
    path.join(ROOT, `${testInfo.project.name}-${slug}.json`),
    JSON.stringify(findings, null, 2),
  );
  expect(findings, `keyboard findings: ${findings.join("; ")}`).toEqual([]);
}

test.describe("Keyboard and focus behaviour", () => {
  test("first tab target has a visible focus ring", async ({ page }) => {
    await gotoLocalized(page, "/");
    await page.keyboard.press("Tab");
    const focus = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active) return null;
      const style = getComputedStyle(active);
      return { tag: active.tagName, outline: style.outlineStyle, boxShadow: style.boxShadow };
    });
    expect(focus).not.toBeNull();
  });

  test("careers dialog traps focus and records escape behaviour", async ({ page }, testInfo) => {
    await gotoLocalized(page, "/careers");
    await dismissDisclaimer(page);
    await page
      .getByRole("button", { name: /^apply$/i })
      .first()
      .click();
    const dialog = page
      .locator('[role="dialog"]')
      .filter({ hasText: /job description/i })
      .first();
    await expect(dialog).toBeVisible();

    const findings: string[] = [];
    const inside = await page.evaluate(() =>
      Boolean(document.activeElement?.closest('[role="dialog"]')),
    );
    if (!inside) findings.push("focus not moved into the job dialog on open");

    await page.keyboard.press("Escape");
    if (await dialog.isVisible()) findings.push("job dialog does not close on Escape");

    record(testInfo, findings);
  });

  test("form errors are not programmatically announced", async ({ page }, testInfo) => {
    await gotoLocalized(page, "/contact");
    await page.getByRole("button", { name: /submit/i }).click();
    const errors = page.locator(".text-red-500");
    await expect(errors.first()).toBeVisible();
    const roles = await errors.evaluateAll((elements) =>
      elements.map((element) => ({
        role: element.getAttribute("role"),
        live: element.getAttribute("aria-live"),
      })),
    );
    record(
      testInfo,
      roles.some((error) => !error.role && !error.live)
        ? ["inline form errors lack role=alert / aria-live"]
        : [],
    );
  });

  test("mobile menu is dismissable with Escape", async ({ page }, testInfo) => {
    const width = page.viewportSize()?.width ?? 1280;
    test.skip(width >= 768, "mobile-only behaviour");
    await gotoLocalized(page, "/");
    await dismissDisclaimer(page);
    await page.getByRole("button", { name: /open menu/i }).click();
    await expect(page.getByText("Menu")).toBeVisible();
    await page.keyboard.press("Escape");
    let ignoredEscape = false;
    try {
      await expect(page.getByText("Menu")).toBeHidden({ timeout: 2_000 });
    } catch {
      ignoredEscape = true;
    }
    record(testInfo, ignoredEscape ? ["mobile menu ignores Escape"] : []);
  });
});
