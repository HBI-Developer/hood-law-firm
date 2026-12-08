import { expect, gotoLocalized, type Locale, test, waitForAppReady } from "../fixtures";
import { firstArticleSlug } from "../helpers/data";
import {
  collectBrowserErrors,
  collectDomSanity,
  collectServerErrors,
  findErrorBoundaryText,
  injectGremlins,
  isHydrationError,
  isNoiseConsoleError,
  parseCsvEnv,
  parseSeedList,
  unleashGremlins,
} from "../helpers/gremlins";

/**
 * Monkey (fuzz) testing: seeded gremlins click, type, fill forms and scroll
 * at random. The app passes if nothing crashes and nothing degrades:
 * no uncaught page errors, no hydration mismatches, no app-origin 5xx, no
 * application console errors, no error boundary rendered, DOM still sane.
 *
 * Matrix: every public route in `en`, home/contact/careers also in `ar`
 * (RTL), plus a deliberate 404. The mobile project runs a 5-target subset.
 *
 * Replays and sweeps (same seed + route = same attack sequence):
 *   GREMLINS_SEED=7 pnpm test:e2e:monkey                          # one seed, all routes
 *   GREMLINS_ROUTE=/contact GREMLINS_SEED=7 pnpm test:e2e:monkey  # one route+seed
 *   GREMLINS_SEEDS=1-20 GREMLINS_ROUTES=/,/contact pnpm test:e2e:monkey
 *   pnpm test:e2e:monkey:sweep -- --from 1 --to 20                # scripted sweep
 * Filters: GREMLINS_ROUTES (comma list; "/" matches only home, longer
 * entries match by substring), GREMLINS_LOCALE=en|ar.
 */
interface MonkeyTarget {
  path: string;
  locale: Locale;
  /** Fixed Chance seed for the default (non-sweep) run. */
  seed: number;
  /** Also exercised by the monkey-mobile (touch) project. */
  mobile?: boolean;
  /** Deliberate unknown URL: must render the NotFound boundary, not crash. */
  expectBoundary?: boolean;
}

const TARGETS: MonkeyTarget[] = [
  { path: "/", locale: "en", seed: 42, mobile: true },
  { path: "/about", locale: "en", seed: 46 },
  { path: "/services", locale: "en", seed: 47 },
  { path: "/service/corporate", locale: "en", seed: 48 },
  { path: "/blog", locale: "en", seed: 44 },
  { path: `/article/${firstArticleSlug("en")}`, locale: "en", seed: 49 },
  { path: "/careers", locale: "en", seed: 45 },
  { path: "/contact", locale: "en", seed: 43, mobile: true },
  { path: "/legal/privacy-policy", locale: "en", seed: 50 },
  { path: "/__monkey-missing__", locale: "en", seed: 51, expectBoundary: true },
  { path: "/", locale: "ar", seed: 52, mobile: true },
  { path: "/contact", locale: "ar", seed: 54, mobile: true },
  { path: "/careers", locale: "ar", seed: 53, mobile: true },
];

const routeFilters =
  parseCsvEnv(process.env.GREMLINS_ROUTES) ?? parseCsvEnv(process.env.GREMLINS_ROUTE);
const localeFilter =
  process.env.GREMLINS_LOCALE === "en" || process.env.GREMLINS_LOCALE === "ar"
    ? process.env.GREMLINS_LOCALE
    : undefined;
const sweepSeeds = parseSeedList(process.env.GREMLINS_SEEDS);
const overrideSeed = parseSeedList(process.env.GREMLINS_SEED)?.[0];

function targetsToRun(): MonkeyTarget[] {
  return TARGETS.filter((target) => {
    if (localeFilter && target.locale !== localeFilter) return false;
    if (!routeFilters) return true;
    // Exact match wins; "/" alone must not substring-match every route.
    return routeFilters.some(
      (filter) => filter === target.path || (filter !== "/" && target.path.includes(filter)),
    );
  });
}

async function bodyText(page: import("@playwright/test").Page): Promise<string> {
  // Visible text on purpose: textContent would also match hidden/script text.
  // biome-ignore lint/performance/useDomNodeTextContent: rendered-text semantics required here
  return page.evaluate(() => document.body?.innerText ?? "").catch(() => "");
}

test.describe("Monkey testing (gremlins.js)", () => {
  for (const target of targetsToRun()) {
    const seeds = sweepSeeds ?? [overrideSeed ?? target.seed];
    for (const seed of seeds) {
      const label = `${target.locale}${target.path === "/" ? "/" : target.path} (seed ${seed})`;
      test(`survives a seeded gremlin attack on ${label}`, async ({ page }, testInfo) => {
        test.setTimeout(240_000);
        test.skip(
          testInfo.project.name === "monkey-mobile" && !target.mobile,
          "target is outside the mobile subset",
        );

        const errors = collectBrowserErrors(page);
        const serverErrors = collectServerErrors(page);
        await injectGremlins(page);
        await gotoLocalized(page, target.path, target.locale);

        await unleashGremlins(page, { seed });

        // apps may have navigated internally; assert settled state, then errors.
        await waitForAppReady(page);
        const sanity = await collectDomSanity(page);
        const boundaryText = findErrorBoundaryText(await bodyText(page));

        expect(sanity.bodyAttached, `body detached after attack on ${label}`).toBe(true);
        expect(sanity.bodyChildCount, `empty body after attack on ${label}`).toBeGreaterThan(0);

        if (target.expectBoundary) {
          // The monkey may legitimately click "Back to Home" and wander off;
          // the settled page just has to be sane. Then prove the deliberate
          // 404 itself still renders the NotFound boundary.
          expect(
            boundaryText !== null || sanity.mainCount === 1,
            `settled page is neither the 404 boundary nor a sane page on ${label}`,
          ).toBe(true);
          await gotoLocalized(page, target.path, target.locale);
          expect(
            findErrorBoundaryText(await bodyText(page)),
            `deliberate 404 must render the NotFound boundary on ${label}`,
          ).not.toBeNull();
        } else {
          expect(boundaryText, `error boundary rendered after attack on ${label}`).toBeNull();
          expect(sanity.mainCount, `expected exactly one <main> after attack on ${label}`).toBe(1);
          await expect(page.locator("main")).toBeVisible();
        }

        const gremlinLog = await page.evaluate(() => window.__gremlinsLog ?? []).catch(() => []);
        testInfo.annotations.push({
          type: "gremlins",
          description:
            `seed=${seed} locale=${target.locale} pageErrors=${errors.pageErrors.length} ` +
            `consoleErrors=${errors.consoleErrors.length} server5xx=${serverErrors.length} ` +
            `log=${gremlinLog.slice(0, 5).join(" | ")}`,
        });

        expect(errors.pageErrors, `uncaught page errors on ${label}`).toEqual([]);
        expect(serverErrors, `app-origin 5xx responses on ${label}`).toEqual([]);
        expect(
          errors.consoleErrors.filter((message) => isHydrationError(message)),
          `hydration mismatches on ${label}`,
        ).toEqual([]);
        expect(
          errors.consoleErrors.filter((message) => !isNoiseConsoleError(message)),
          `application console errors on ${label}`,
        ).toEqual([]);
      });
    }
  }
});
