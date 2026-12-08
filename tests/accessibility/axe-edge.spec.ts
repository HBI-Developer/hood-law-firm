import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, gotoLocalized, test } from "../fixtures";

const REPORT_DIR = path.join(process.cwd(), "reports", "e2e", "axe");

function record(name: string, violations: unknown) {
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(
    path.join(REPORT_DIR, `${name.replace(/[^a-z0-9]+/gi, "-")}.json`),
    JSON.stringify(violations, null, 2),
  );
}

async function scanNonBlocking(page: import("@playwright/test").Page, name: string, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
  record(name, results.violations);
  const blocking = results.violations.filter((violation) =>
    ["critical", "serious"].includes(violation.impact ?? ""),
  );
  expect(
    blocking.map((violation) => `${violation.id}: ${violation.nodes.length} node(s)`),
    `serious/critical axe violations on ${label}`,
  ).toEqual([]);
}

test.describe("Reduced-motion accessibility", () => {
  test.use({ reducedMotion: "reduce" });

  for (const locale of ["en", "ar"] as const) {
    for (const route of ["/", "/contact"] as const) {
      test(`${locale}${route} reduced-motion scan`, async ({ page }, testInfo) => {
        await gotoLocalized(page, route, locale);
        const prefersReduced = await page.evaluate(
          () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        );
        expect(prefersReduced, "reduced-motion emulation not active").toBe(true);
        await scanNonBlocking(
          page,
          `${testInfo.project.name}-reduced-${locale}-${route}`,
          `${locale}${route} (reduced motion)`,
        );
      });
    }
  }
});

test.describe("RTL (Arabic) accessibility", () => {
  for (const route of ["/", "/blog", "/contact"] as const) {
    test(`ar${route} renders rtl and passes axe`, async ({ page }, testInfo) => {
      await gotoLocalized(page, route, "ar");
      const dir = await page.evaluate(() => document.documentElement.dir);
      expect(dir, "Arabic locale must render right-to-left").toBe("rtl");
      await scanNonBlocking(page, `${testInfo.project.name}-rtl-ar-${route}`, `ar${route} (RTL)`);
    });
  }
});
