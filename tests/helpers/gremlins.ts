import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

/**
 * Gremlins.js (monkey testing) wiring for Playwright.
 *
 * The library ships as a UMD bundle (`window.gremlins`, no TS types), so it is
 * injected with `addInitScript` — the pattern from the gremlins.js README —
 * and driven from `page.evaluate` with the minimal typings below.
 *
 * Reproducibility: the horde's randomizer is a seeded Chance instance.
 * Override with `GREMLINS_SEED` / `GREMLINS_ATTACKS` env vars, e.g.
 * `GREMLINS_SEED=7 GREMLINS_ATTACKS=2000 pnpm test:e2e:monkey`.
 * Seed sweeps (`GREMLINS_SEEDS=1-20`) are expanded by the spec, not here.
 */

type ClickerConfig = {
  clickTypes?: string[];
  canClick?: (element: Element) => boolean;
  showAction?: (x: number, y: number) => void;
};

interface GremlinsGlobal {
  Chance: new (seed: number) => unknown;
  createHorde: (config: Record<string, unknown>) => {
    unleash: () => Promise<void>;
    stop: () => void;
  };
  species: {
    clicker: (config?: ClickerConfig) => unknown;
    formFiller: (config?: { showAction?: () => void }) => unknown;
    toucher: (config?: {
      canTouch?: (element: Element) => boolean;
      showAction?: () => void;
    }) => unknown;
    scroller: (config?: { showAction?: () => void }) => unknown;
    typer: (config?: {
      targetElement?: (x: number, y: number) => Element;
      showAction?: () => void;
    }) => unknown;
  };
  mogwais: {
    alert: () => unknown;
    gizmo: (config?: { maxErrors: number }) => unknown;
  };
  strategies: {
    distribution: (config?: { nb?: number; delay?: number }) => unknown;
  };
}

declare global {
  interface Window {
    gremlins?: GremlinsGlobal;
    /** warn/error lines captured from the horde logger, populated by unleashGremlins. */
    __gremlinsLog?: string[];
  }
}

export interface GremlinsOptions {
  /** Chance seed. Same seed + route = same attack sequence. Default 42. */
  seed?: number;
  /** Number of gremlin actions. Default 1000 (~10s at the default delay). */
  attacks?: number;
  /** Delay between actions, ms. Default 10. */
  delay?: number;
}

export interface BrowserErrors {
  pageErrors: string[];
  consoleErrors: string[];
}

function envNumber(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** Inject the gremlins.js bundle so `window.gremlins` exists on every navigation. Call before `goto`. */
export async function injectGremlins(page: Page): Promise<void> {
  // Package `main` points at the UMD bundle; resolving it keeps the path
  // correct under pnpm's node_modules layout (and visible to knip).
  const bundlePath = createRequire(import.meta.url).resolve("gremlins.js");
  await page.addInitScript({ path: bundlePath });
}

/**
 * Collect uncaught page errors and console errors. Attach BEFORE navigation;
 * the returned arrays fill as the test runs.
 */
export function collectBrowserErrors(page: Page): BrowserErrors {
  const errors: BrowserErrors = { pageErrors: [], consoleErrors: [] };
  page.on("pageerror", (error) => errors.pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.consoleErrors.push(message.text());
  });
  return errors;
}

/**
 * Console errors that are resource-load noise rather than application faults:
 * random clicks land on mocked maps/media routes, and random form fills make
 * the (stubbed) submission endpoints 4xx. Page errors stay strictly gated,
 * and app-origin 5xx responses are gated separately via collectServerErrors.
 * Hydration mismatches are never noise.
 */
export function isNoiseConsoleError(message: string): boolean {
  if (isHydrationError(message)) return false;
  return /failed to load resource|net::ERR_|\(404\)|\(403\)|\(422\)|\(429\)|\(500\)|\(502\)|\(503\)/i.test(
    message,
  );
}

/** React hydration failures: server/client markup diverged. Always a real bug. */
export function isHydrationError(message: string): boolean {
  return /hydrat|did not match|didn't match|server-rendered|text content does not match/i.test(
    message,
  );
}

/**
 * Collect >=500 responses from the app origin (the test server). Third-party
 * noise (mocked fonts/maps/icons/CDN) is excluded by origin. Attach BEFORE
 * navigation; the returned array fills as the test runs.
 */
export function collectServerErrors(page: Page): string[] {
  const serverErrors: string[] = [];
  page.on("response", (response) => {
    if (response.status() < 500) return;
    let url: URL;
    try {
      url = new URL(response.url());
    } catch {
      return;
    }
    const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    let sameOrigin = false;
    try {
      const pageUrl = page.url();
      sameOrigin = pageUrl.startsWith("http") && new URL(pageUrl).origin === url.origin;
    } catch {
      sameOrigin = false;
    }
    if (isLocalHost || sameOrigin) {
      serverErrors.push(`${response.status()} ${response.request().method()} ${url.pathname}`);
    }
  });
  return serverErrors;
}

/**
 * Visible-text signatures of the app's error boundaries, both locales:
 * root ErrorBoundary ("An unexpected error occurred"), route boundaries
 * (error_fetching_data title, "<status> - <text>"), and the 404 NotFound.
 * Deliberately exact phrases so article/blog copy cannot false-positive.
 */
export const ERROR_BOUNDARY_PATTERNS: RegExp[] = [
  /unable to fetch data at the moment/i,
  /an unexpected error occurred/i,
  /sorry, something went wrong while processing your request/i,
  /page not found/i,
  /^(404|500|502|503)\s*[-–—]\s*(not found|internal server error|service unavailable|bad gateway)/im,
  /تعذر جلب البيانات حالياً/,
  /حدث خطأ غير متوقع/,
  /عذراً، حدث خطأ ما/,
];

/** First boundary signature found in `text`, or null when the page is healthy. */
export function findErrorBoundaryText(text: string): string | null {
  for (const pattern of ERROR_BOUNDARY_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return match[0];
  }
  return null;
}

export interface DomSanity {
  bodyAttached: boolean;
  mainCount: number;
  bodyChildCount: number;
}

/** Structural sanity after an attack: body present, exactly the expected landmarks. */
export async function collectDomSanity(page: Page): Promise<DomSanity> {
  return page.evaluate(() => ({
    bodyAttached: document.body !== null,
    mainCount: document.querySelectorAll("main").length,
    bodyChildCount: document.body?.childElementCount ?? 0,
  }));
}

/** Parse GREMLINS_SEEDS-style values: "7", "1,3,5", or "1-20". Invalid input -> undefined. */
export function parseSeedList(value: string | undefined): number[] | undefined {
  if (!value?.trim()) return undefined;
  const seeds: number[] = [];
  for (const part of value.split(",")) {
    const trimmed = part.trim();
    const range = /^(\d+)-(\d+)$/.exec(trimmed);
    if (range) {
      const from = Number(range[1]);
      const to = Number(range[2]);
      if (from < 1 || to < from || to - from > 199) return undefined;
      for (let seed = from; seed <= to; seed++) seeds.push(seed);
    } else if (/^\d+$/.test(trimmed)) {
      const seed = Number(trimmed);
      if (seed < 1) return undefined;
      seeds.push(seed);
    } else {
      return undefined;
    }
  }
  return seeds.length > 0 ? seeds : undefined;
}

/** Comma-separated env var as trimmed non-empty entries, or undefined when unset/empty. */
export function parseCsvEnv(value: string | undefined): string[] | undefined {
  if (!value?.trim()) return undefined;
  const entries = value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  return entries.length > 0 ? entries : undefined;
}

/** Unleash a seeded horde on the current page and wait until it stops. */
export async function unleashGremlins(
  page: Page,
  { seed, attacks, delay }: GremlinsOptions = {},
): Promise<void> {
  const options = {
    seed: seed ?? envNumber("GREMLINS_SEED", 42),
    attacks: attacks ?? envNumber("GREMLINS_ATTACKS", 1000),
    delay: delay ?? 10,
  };

  await page.evaluate(({ seed, attacks, delay }) => {
    const gremlins = window.gremlins;
    if (!gremlins)
      throw new Error("gremlins.js not injected — call injectGremlins(page) before goto()");

    window.__gremlinsLog = [];
    const record =
      (level: string) =>
      (...args: unknown[]) => {
        if (window.__gremlinsLog && window.__gremlinsLog.length < 200) {
          window.__gremlinsLog.push(`${level}: ${args.map(String).join(" ")}`);
        }
      };

    // Backstop for canInteract: same-origin anchors that are NOT React
    // Router <Link>s (plain <a href> in chrome/footer copy) would otherwise
    // full-reload and destroy the horde mid-attack. preventDefault in the
    // capture phase does not stop propagation, so <Link>'s own onClick still
    // receives the event and navigates client-side; plain anchors go inert.
    // Native form submission gets the same treatment — RR <Form> handlers
    // run (and call the action) without the browser reloading the page.
    const guardNavigation = (event: Event) => {
      if (event.type === "submit") {
        event.preventDefault();
        return;
      }
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a");
      if (!anchor || anchor.target === "_blank") return;
      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin === window.location.origin) event.preventDefault();
      } catch {
        // Non-URL href (javascript:, #): nothing to guard.
      }
    };
    window.addEventListener("click", guardNavigation, true);
    window.addEventListener("submit", guardNavigation, true);
    const removeGuards = () => {
      window.removeEventListener("click", guardNavigation, true);
      window.removeEventListener("submit", guardNavigation, true);
    };

    const horde = gremlins.createHorde({
      randomizer: new gremlins.Chance(seed),
      // Custom logger: keeps fps/alert mogwai chatter off console.error, which
      // the gizmo counts. warn/error lines land in window.__gremlinsLog.
      logger: { log: () => {}, info: () => {}, warn: record("warn"), error: record("error") },
      species: [
        gremlins.species.clicker({
          clickTypes: [
            "click",
            "click",
            "dblclick",
            "mousedown",
            "mouseup",
            "mouseover",
            "mousemove",
          ],
          // Never follow a link out of the app: a full navigation unloads the
          // horde mid-attack and the unleash promise never resolves.
          canClick: (element) => {
            const anchor = element.closest("a");
            if (!anchor) return true;
            const href = anchor.getAttribute("href") ?? "";
            if (/^(mailto:|tel:|https?:\/\/wa\.me)/i.test(href)) return false;
            if (anchor.target === "_blank") return false;
            try {
              return new URL(anchor.href, window.location.href).origin === window.location.origin;
            } catch {
              return false;
            }
          },
          showAction: () => {}, // no red marker divs polluting the DOM/screenshots
        }),
        // showAction is a noop for every species: the default markers mutate
        // the DOM from setTimeout callbacks and could surface as page errors
        // the app never caused.
        gremlins.species.formFiller({ showAction: () => {} }),
        gremlins.species.toucher({ showAction: () => {} }),
        gremlins.species.scroller({ showAction: () => {} }),
        gremlins.species.typer({
          // Upstream typer dispatchEvents on elementFromPoint() with no null
          // guard; over points with no hit target unleash() rejects. Fall
          // back to <body> so the keypress targets something dispatchable.
          targetElement: (x, y) => document.elementFromPoint(x, y) ?? document.body,
          showAction: () => {},
        }),
      ],
      // alert stops window.alert() blocking the run; gizmo stops the horde
      // after 10 window.onerror/console.error hits. The fps mogwai is left
      // out — headless software rendering sits under its 10fps error line.
      mogwais: [gremlins.mogwais.alert(), gremlins.mogwais.gizmo({ maxErrors: 10 })],
      strategies: [gremlins.strategies.distribution({ nb: attacks, delay })],
    });
    return horde.unleash().then(
      () => removeGuards(),
      (error: unknown) => {
        removeGuards();
        throw error;
      },
    );
  }, options);
}
