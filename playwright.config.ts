import { mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { TEST_ENV } from "./tests/helpers/db";

mkdirSync(path.join(process.cwd(), "reports", "e2e"), { recursive: true });

const screenSizes = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : 3,
  reporter: [
    ["list", {}],
    ["html", { open: "never", outputFolder: "playwright-report" }],
    ["json", { outputFile: "reports/e2e/results.json" }],
  ],
  outputDir: "test-results/artifacts",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: "integration",
      testMatch: "tests/integration/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      name: "functional-desktop",
      testMatch: "tests/functional/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      name: "functional-mobile-iphone13",
      testMatch: "tests/functional/**/*.spec.ts",
      // Keep all device emulation on the installed Chromium binary.
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    {
      name: "functional-mobile-pixel7",
      testMatch: "tests/functional/**/*.spec.ts",
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "a11y-desktop",
      testMatch: "tests/accessibility/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      name: "a11y-mobile",
      testMatch: "tests/accessibility/**/*.spec.ts",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    {
      name: "edge",
      testMatch: "tests/edge/**/*.spec.ts",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      name: "visual-regression-desktop",
      testMatch: "tests/visual-regression/**/*.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 720 },
        reducedMotion: "reduce",
      },
    },
    {
      name: "visual-regression-mobile",
      testMatch: "tests/visual-regression/**/*.spec.ts",
      use: {
        ...devices["iPhone 13"],
        defaultBrowserType: "chromium",
        reducedMotion: "reduce",
      },
    },
    ...screenSizes.map(({ width, height }) => ({
      name: `visual-${width}x${height}`,
      testMatch: "tests/visual/**/*.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width, height },
        deviceScaleFactor: 1,
      },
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
