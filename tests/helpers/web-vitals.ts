import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { Page } from "@playwright/test";

// Resolve through the package entry so the pnpm layout stays correct (and
// knip sees the dependency); the IIFE build ships next to the UMD entry.
const VITALS_BUNDLE = path.join(
  path.dirname(createRequire(import.meta.url).resolve("web-vitals/attribution.js")),
  "web-vitals.attribution.iife.js",
);

export interface VitalMetric {
  name: "LCP" | "CLS" | "INP" | "FCP" | "TTFB";
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  delta: number;
  attribution?: Record<string, unknown>;
}

declare global {
  interface Window {
    __vitals?: VitalMetric[];
    webVitals?: Record<string, (callback: (metric: VitalMetric) => void) => void>;
  }
}

/** Injects the web-vitals IIFE before any app code runs. */
export async function installWebVitals(page: Page) {
  // addInitScript evaluates in a function scope; export the IIFE's var explicitly.
  const bundle = `${readFileSync(VITALS_BUNDLE, "utf8")}\nwindow.webVitals = webVitals;\n`;
  await page.addInitScript({ content: bundle });
  await page.addInitScript(() => {
    window.__vitals = [];
    const record = (metric: VitalMetric) => {
      window.__vitals?.push({
        name: metric.name,
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        attribution: metric.attribution,
      });
    };
    for (const name of ["onLCP", "onCLS", "onINP", "onFCP", "onTTFB"]) {
      window.webVitals?.[name]?.(record);
    }
  });
}

async function readWebVitals(page: Page): Promise<VitalMetric[]> {
  return page.evaluate(() => window.__vitals ?? []);
}

/** Metrics are emitted asynchronously; give the observer a settle window. */
export async function collectWebVitals(page: Page, settleMs = 2500) {
  await page.waitForTimeout(settleMs);
  // web-vitals finalizes LCP/CLS on page hide; headless pages stay visible.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(200);
  return readWebVitals(page);
}

export function metricMap(metrics: VitalMetric[]) {
  return Object.fromEntries(metrics.map((metric) => [metric.name, metric])) as Record<
    VitalMetric["name"],
    VitalMetric | undefined
  >;
}
