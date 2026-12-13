import { mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { TEST_ENV } from "./tests/helpers/db";

mkdirSync(path.join(process.cwd(), "reports", "e2e"), { recursive: true });

/** Production build only: dev-server metrics are not representative. */
export default defineConfig({
  testDir: "./tests/performance",
  outputDir: "test-results/perf-artifacts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  reporter: [
    ["list", {}],
    ["json", { outputFile: "reports/e2e/perf-results.json" }],
  ],
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    screenshot: "off",
    video: "off",
  },
  projects: [
    {
      name: "perf-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      name: "perf-mobile-iphone13",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: {
    command:
      "mkdir -p test-results && cp app/databases/hoodbinadel test-results/e2e-db.sqlite && pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { ...TEST_ENV, PORT: "3000" },
  },
});
