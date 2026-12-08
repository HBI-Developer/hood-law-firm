/**
 * Monkey seed sweep: runs the gremlins suite once over a range/list of
 * Chance seeds (single build+server for the whole sweep) and summarizes
 * failures into reports/e2e/monkey/sweep-summary.json.
 *
 * Usage:
 *   pnpm test:e2e:monkey:sweep                                  # seeds 1-20, core en routes
 *   pnpm test:e2e:monkey:sweep -- --from 1 --to 5
 *   pnpm test:e2e:monkey:sweep -- --seeds 3,7,42 --routes /contact --locale ar
 *   pnpm test:e2e:monkey:sweep -- --attacks 3000                 # heavier horde per run
 *
 * Exit code mirrors Playwright's (nonzero when any run fails).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const RESULTS_JSON = path.join(process.cwd(), "reports", "e2e", "monkey-results.json");
const SUMMARY_JSON = path.join(process.cwd(), "reports", "e2e", "monkey", "sweep-summary.json");

function printHelp(): void {
  console.log(
    [
      "Monkey seed sweep (gremlins.js)",
      "",
      "  --from N --to M     seed range (default: 1-20)",
      "  --seeds LIST        explicit seeds, e.g. 3,7,42 (overrides --from/--to)",
      "  --routes LIST       comma-separated route filters (default: /,/contact,/blog,/careers)",
      "  --locale en|ar|all  locale filter (default: en)",
      "  --attacks N         gremlin actions per run (default: GREMLINS_ATTACKS or 1000)",
      "  --help              this text",
    ].join("\n"),
  );
}

interface SweepOptions {
  seeds: string;
  routes: string;
  locale?: string;
  attacks?: string;
}

function parseArgs(argv: string[]): SweepOptions | undefined {
  let from = 1;
  let to = 20;
  let seeds: string | undefined;
  let routes = "/,/contact,/blog,/careers";
  let locale: string | undefined = "en";
  let attacks: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    // pnpm forwards the `--` separator to the script; ignore it.
    if (arg === "--") continue;
    const next = argv[i + 1];
    const takeValue = (flag: string): string => {
      if (next === undefined) throw new Error(`${flag} requires a value`);
      i++;
      return next;
    };
    switch (arg) {
      case "--from":
        from = Number(takeValue(arg));
        break;
      case "--to":
        to = Number(takeValue(arg));
        break;
      case "--seeds":
        seeds = takeValue(arg);
        break;
      case "--routes":
        routes = takeValue(arg);
        break;
      case "--locale":
        locale = takeValue(arg);
        break;
      case "--attacks":
        attacks = takeValue(arg);
        break;
      case "--help":
      case "-h":
        printHelp();
        return undefined;
      default:
        throw new Error(`unknown argument: ${arg} (see --help)`);
    }
  }

  if (!seeds) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from) {
      throw new Error(`invalid seed range: --from ${from} --to ${to}`);
    }
    seeds = `${from}-${to}`;
  }
  if (attacks !== undefined && (!/^\d+$/.test(attacks) || Number(attacks) < 1)) {
    throw new Error(`invalid --attacks value: ${attacks}`);
  }

  return { seeds, routes, locale: locale === "all" ? undefined : locale, attacks };
}

interface PlaywrightTestResult {
  status?: string;
  errors?: Array<{ message?: string }>;
}
interface PlaywrightTest {
  projectName?: string;
  results?: PlaywrightTestResult[];
}
interface PlaywrightSpec {
  title?: string;
  file?: string;
  tests?: PlaywrightTest[];
}
interface PlaywrightSuite {
  specs?: PlaywrightSpec[];
  suites?: PlaywrightSuite[];
}
interface PlaywrightReport {
  stats?: {
    expected?: number;
    skipped?: number;
    unexpected?: number;
    flaky?: number;
  };
  suites?: PlaywrightSuite[];
}

function collectFailures(suites: PlaywrightSuite[] | undefined, failures: string[]): void {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      for (const testCase of spec.tests ?? []) {
        for (const result of testCase.results ?? []) {
          if (result.status === "failed" || result.status === "timedOut") {
            const firstError = result.errors?.[0]?.message?.split("\n")[0] ?? result.status;
            failures.push(`[${testCase.projectName ?? "?"}] ${spec.title ?? "?"} — ${firstError}`);
          }
        }
      }
    }
    collectFailures(suite.suites, failures);
  }
}

function main(): number {
  const options = parseArgs(process.argv.slice(2));
  if (!options) return 0;

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GREMLINS_SEEDS: options.seeds,
    GREMLINS_ROUTES: options.routes,
  };
  if (options.locale) env.GREMLINS_LOCALE = options.locale;
  else delete env.GREMLINS_LOCALE;
  if (options.attacks) env.GREMLINS_ATTACKS = options.attacks;

  console.log(
    `monkey sweep: seeds=${options.seeds} routes=${options.routes} locale=${options.locale ?? "all"}`,
  );

  let exitCode = 0;
  try {
    execFileSync("pnpm", ["exec", "playwright", "test", "--config=playwright.monkey.config.ts"], {
      stdio: "inherit",
      env,
    });
  } catch (error) {
    const status = (error as { status?: number }).status;
    exitCode = typeof status === "number" && status > 0 ? status : 1;
  }

  const failures: string[] = [];
  let totals: PlaywrightReport["stats"] = {};
  if (existsSync(RESULTS_JSON)) {
    const report = JSON.parse(readFileSync(RESULTS_JSON, "utf8")) as PlaywrightReport;
    totals = report.stats ?? {};
    collectFailures(report.suites, failures);
  } else {
    failures.push("monkey-results.json missing after run — see Playwright output above");
    exitCode = exitCode || 1;
  }

  mkdirSync(path.dirname(SUMMARY_JSON), { recursive: true });
  writeFileSync(
    SUMMARY_JSON,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        seeds: options.seeds,
        routes: options.routes,
        locale: options.locale ?? "all",
        attacks: options.attacks ?? process.env.GREMLINS_ATTACKS ?? "1000 (default)",
        exitCode,
        stats: totals,
        failures,
      },
      null,
      2,
    ),
  );

  console.log(
    `\nmonkey sweep done: passed=${totals.expected ?? "?"} skipped=${totals.skipped ?? "?"} ` +
      `failed=${totals.unexpected ?? failures.length} (summary: ${path.relative(process.cwd(), SUMMARY_JSON)})`,
  );
  for (const failure of failures) console.log(`  FAIL ${failure}`);
  return exitCode;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`monkey sweep aborted: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 2;
}
