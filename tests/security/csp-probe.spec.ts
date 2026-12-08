import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, gotoLocalized, test } from "../fixtures";

/**
 * Enumerates real CSP violations on the production build.
 *
 * react-aria's jitless feature-probe calls `Function("")`, which the strict
 * production policy blocks by design (and the library catches). That single
 * `eval` violation is expected; anything else (inline script/style blocked
 * by a stale hash, missing source) is a genuine policy bug and fails here.
 */
const ROUTES = ["/", "/contact", "/careers"] as const;

for (const route of ROUTES) {
  test(`CSP violations on ${route} are only the react-aria eval probe`, async ({
    page,
  }, testInfo) => {
    await page.addInitScript(() => {
      const w = window as unknown as {
        __cspViolations?: Array<{ directive: string; blocked: string; source: string }>;
      };
      w.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (event) => {
        w.__cspViolations?.push({
          directive: event.violatedDirective,
          blocked: event.blockedURI,
          source: event.sourceFile ?? "",
        });
      });
    });

    await gotoLocalized(page, route);
    await page.waitForTimeout(2_000);

    const violations = (await page.evaluate(
      () => (window as unknown as { __cspViolations?: unknown[] }).__cspViolations ?? [],
    )) as Array<{ directive: string; blocked: string; source: string }>;

    const outDir = path.join(process.cwd(), "reports", "e2e", "security");
    mkdirSync(outDir, { recursive: true });
    writeFileSync(
      path.join(
        outDir,
        `csp-violations-${testInfo.project.name}-${route.replace(/\W/g, "-")}.json`,
      ),
      JSON.stringify(violations, null, 2),
    );

    const unexpected = violations.filter((violation) => violation.blocked !== "eval");
    expect(
      unexpected,
      `unexpected CSP violations on ${route}: ${JSON.stringify(unexpected)}`,
    ).toEqual([]);
  });
}
