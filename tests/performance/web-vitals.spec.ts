import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { firstArticleSlug } from "../helpers/data";
import { recordFinding } from "../helpers/findings";
import { applyCpuThrottling, applyNetworkProfile, type NetworkProfile } from "../helpers/throttle";
import { collectWebVitals, installWebVitals, metricMap } from "../helpers/web-vitals";

const OUTPUT = path.join(process.cwd(), "reports", "e2e", "web-vitals.ndjson");
mkdirSync(path.dirname(OUTPUT), { recursive: true });

const PAGES = ["/en", "/en/blog", `/en/article/${firstArticleSlug("en")}`, "/en/contact"];
const PROFILES: NetworkProfile[] = ["wifi", "fast-3g", "slow-3g"];
const CPU_RATES = [1, 4] as const;

for (const profile of PROFILES) {
  for (const cpu of CPU_RATES) {
    for (const route of PAGES) {
      test(`${route} | ${profile} | CPU ${cpu}x`, async ({ page }, testInfo) => {
        await installWebVitals(page);
        await applyNetworkProfile(page, profile);
        await applyCpuThrottling(page, cpu);

        const started = Date.now();
        await page.goto(route, { waitUntil: "load" });
        const loadMs = Date.now() - started;

        // Generate a real interaction so web-vitals can emit INP. Target the
        // disclaimer close specifically: a bare `[class*="bottom-6"] button`
        // also matches the WhatsApp trigger (its wrapper is bottom-6 too),
        // which would open the modal and pollute CLS with its zoom animation.
        const disclaimerClose = page
          .locator('[class*="bottom-6"]')
          .filter({ hasText: /important disclaimer|تنويه مهم/i })
          .locator("button")
          .first();
        if (await disclaimerClose.isVisible().catch(() => false)) {
          await disclaimerClose.click();
        }

        const metrics = await collectWebVitals(page, 1500);
        const map = metricMap(metrics);
        const navigation = await page.evaluate(() => {
          const entry = performance.getEntriesByType(
            "navigation",
          )[0] as PerformanceNavigationTiming;
          return {
            ttfb: entry.responseStart - entry.startTime,
            domContentLoaded: entry.domContentLoadedEventEnd - entry.startTime,
            load: entry.loadEventEnd - entry.startTime,
            transferSize: entry.transferSize,
          };
        });
        const resources = await page.evaluate(() =>
          performance
            .getEntriesByType("resource")
            .reduce(
              (total, entry) => total + ((entry as PerformanceResourceTiming).transferSize || 0),
              0,
            ),
        );

        const record = {
          route,
          network: profile,
          cpu,
          loadMs,
          navigation,
          resourceTransferBytes: resources,
          metrics: map,
        };
        appendFileSync(OUTPUT, `${JSON.stringify(record)}\n`);
        await testInfo.attach("web-vitals", {
          body: JSON.stringify(record, null, 2),
          contentType: "application/json",
        });

        expect(map.FCP, "First Contentful Paint was not captured").toBeDefined();
        const fcpBudget = profile === "wifi" ? 1500 : profile === "fast-3g" ? 3000 : 10000;
        const ttfbBudget = profile === "wifi" ? 800 : profile === "fast-3g" ? 900 : 2600;
        expect(
          map.FCP?.value ?? Infinity,
          `FCP budget exceeded (${route}, ${profile})`,
        ).toBeLessThan(fcpBudget);
        expect(navigation.ttfb, `TTFB budget exceeded (${route}, ${profile})`).toBeLessThan(
          ttfbBudget,
        );
        const cls = map.CLS?.value ?? 0;
        if (cls >= 0.2) {
          recordFinding(
            `perf-cls-${testInfo.project.name}-${route.replace(/\W/g, "-")}-${profile}`,
            { route, network: profile, cpu, cls },
          );
        }
        const clsBudget = testInfo.project.name.includes("mobile") ? 0.3 : 0.2;
        expect(cls, `CLS budget exceeded (${route}, ${profile})`).toBeLessThan(clsBudget);
      });
    }
  }
}
