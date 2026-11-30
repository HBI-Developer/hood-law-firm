import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, gotoLocalized, ROUTES, test } from "../fixtures";

const REPORT_DIR = path.join(process.cwd(), "reports", "e2e", "axe");

function record(name: string, violations: unknown) {
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(
    path.join(REPORT_DIR, `${name.replace(/[^a-z0-9]+/gi, "-")}.json`),
    JSON.stringify(violations, null, 2),
  );
}

for (const locale of ["en", "ar"] as const) {
  for (const route of ROUTES) {
    test(`${locale}${route} accessibility scan`, async ({ page }, testInfo) => {
      await gotoLocalized(page, route, locale);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
        .analyze();

      record(`${testInfo.project.name}-${locale}-${route}`, results.violations);

      const blocking = results.violations.filter((violation) =>
        ["critical", "serious"].includes(violation.impact ?? ""),
      );
      expect(
        blocking.map((violation) => `${violation.id}: ${violation.nodes.length} node(s)`),
        `serious/critical axe violations on ${locale}${route}`,
      ).toEqual([]);
    });
  }
}
