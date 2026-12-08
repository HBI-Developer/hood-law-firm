import { mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { TEST_ENV } from "./tests/helpers/db";

mkdirSync(path.join(process.cwd(), "reports", "e2e"), { recursive: true });

/**
 * Monkey testing (gremlins.js) — opt-in, serial suite. Random actions are
 * seeded per route (see tests/monkey/monkey.spec.ts), so a failure replays
 * with the same GREMLINS_SEED. Run: `pnpm test:e2e:monkey`.
 * Seed sweeps: `pnpm test:e2e:monkey:sweep -- --from 1 --to 20`.
 *
 * Desktop runs the full route/locale matrix; mobile (Pixel 7, touch —
 * exercises the toucher species and the mobile menu) runs a subset.
 *
 * Targets the production build (like the perf suite): the Vite dev server's
 * HMR reload errors fire under gremlin churn and are dev-only noise.
 */
export default defineConfig({
  testDir: "./tests/monkey",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 240_000,
  reporter: [
    ["list", {}],
    ["html", { open: "never", outputFolder: "playwright-report-monkey" }],
    ["json", { outputFile: "reports/e2e/monkey-results.json" }],
  ],
  outputDir: "test-results/monkey-artifacts",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: "monkey-desktop",
      testMatch: "tests/monkey/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      // Touch profile: the horde's toucher species plus the mobile menu.
      // Chromium-based so CI needs no WebKit download for this suite.
      name: "monkey-mobile",
      testMatch: "tests/monkey/**/*.spec.ts",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: {
    command:
      "pnpm build && mkdir -p test-results && cp app/databases/hoodbinadel test-results/e2e-db.sqlite && pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: { ...TEST_ENV, PORT: "3000", NODE_ENV: "production" },
  },
});
