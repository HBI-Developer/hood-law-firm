import { mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { TEST_ENV } from "./tests/helpers/db";

mkdirSync(path.join(process.cwd(), "reports", "e2e", "mobile"), { recursive: true });

const chromiumDevices = [
  ["iphone-se", devices["iPhone SE"]],
  ["iphone-se-landscape", devices["iPhone SE landscape"]],
  ["iphone13", devices["iPhone 13"]],
  ["iphone13-landscape", devices["iPhone 13 landscape"]],
  ["pixel7", devices["Pixel 7"]],
  ["pixel7-landscape", devices["Pixel 7 landscape"]],
  ["ipad", devices["iPad (gen 7)"]],
] as const;

const webkitDevices = [
  ["webkit-iphone13", devices["iPhone 13"]],
  ["webkit-iphone13-landscape", devices["iPhone 13 landscape"]],
  ["webkit-ipad", devices["iPad (gen 7)"]],
] as const;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 2,
  retries: 1,
  reporter: [
    ["list", {}],
    ["html", { open: "never", outputFolder: "playwright-report-mobile" }],
    ["json", { outputFile: "reports/e2e/mobile-results.json" }],
  ],
  outputDir: "test-results/mobile-artifacts",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    ...chromiumDevices.map(([name, descriptor]) => ({
      name: `mobile-${name}`,
      testMatch: "tests/mobile/**/*.spec.ts",
      use: { ...descriptor, defaultBrowserType: "chromium" as const },
    })),
    ...webkitDevices.map(([name, descriptor]) => ({
      name: `safari-${name}`,
      testMatch: "tests/mobile/**/*.spec.ts",
      use: { ...descriptor, defaultBrowserType: "webkit" as const },
    })),
  ],
  webServer: {
    command:
      "mkdir -p test-results && cp app/databases/hoodbinadel test-results/e2e-db.sqlite && pnpm dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: TEST_ENV,
  },
});
