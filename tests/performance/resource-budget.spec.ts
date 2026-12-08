import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { firstArticleSlug } from "../helpers/data";
import { recordFinding } from "../helpers/findings";

const OUTPUT = path.join(process.cwd(), "reports", "e2e", "resource-budget.ndjson");
mkdirSync(path.dirname(OUTPUT), { recursive: true });

const PAGES = ["/en", "/en/blog", `/en/article/${firstArticleSlug("en")}`, "/en/contact"];

/**
 * Payload budgets on the production build (playwright.perf.config.ts).
 * Hard caps catch blowups; softer thresholds record findings for triage
 * without flaking on CDN imagery variance.
 */
const BUDGETS = {
  totalBytes: 5_000_000,
  jsBytes: 2_000_000,
  singleResourceBytes: 2_000_000,
  findingTotalBytes: 3_000_000,
  findingJsBytes: 1_200_000,
} as const;

for (const route of PAGES) {
  test(`${route} | resource budget`, async ({ page }, testInfo) => {
    await page.goto(route, { waitUntil: "load" });
    await page.waitForTimeout(1_000);

    const data = await page.evaluate(() => {
      const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const byType: Record<string, number> = {};
      let total = 0;
      let largest: { name: string; bytes: number } = { name: "", bytes: 0 };
      for (const entry of entries) {
        const bytes = entry.transferSize || entry.encodedBodySize || 0;
        total += bytes;
        const type = entry.initiatorType || "other";
        byType[type] = (byType[type] ?? 0) + bytes;
        if (bytes > largest.bytes) largest = { name: entry.name, bytes };
      }
      return {
        total,
        count: entries.length,
        byType,
        largest,
        navigationTransfer:
          (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
            ?.transferSize ?? 0,
      };
    });

    const record = { route, project: testInfo.project.name, ...data, budgets: BUDGETS };
    appendFileSync(OUTPUT, `${JSON.stringify(record)}\n`);
    await testInfo.attach("resource-budget", {
      body: JSON.stringify(record, null, 2),
      contentType: "application/json",
    });

    if (
      data.total > BUDGETS.findingTotalBytes ||
      (data.byType.script ?? 0) > BUDGETS.findingJsBytes
    ) {
      recordFinding(
        `resource-budget-${testInfo.project.name}-${route.replace(/\W/g, "-")}`,
        record,
      );
    }

    expect(data.total, `total transfer budget exceeded on ${route}`).toBeLessThan(
      BUDGETS.totalBytes + data.navigationTransfer,
    );
    expect(data.byType.script ?? 0, `JS budget exceeded on ${route}`).toBeLessThan(
      BUDGETS.jsBytes + 200_000,
    );
    expect(data.largest.bytes, `single-resource budget exceeded on ${route}`).toBeLessThan(
      BUDGETS.singleResourceBytes,
    );
  });
}
