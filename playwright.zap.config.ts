import { mkdirSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { TEST_ENV } from "./tests/helpers/db";
import { zapTarget } from "./tests/helpers/zap";

if (!process.env.ZAP_API_KEY) {
  try {
    (process as NodeJS.Process & { loadEnvFile?: (file?: string) => void }).loadEnvFile?.(".env");
  } catch {
    // CI injects the key directly.
  }
}

// Force localhost traffic through the ZAP proxy instead of env NO_PROXY.
delete process.env.NO_PROXY;
delete process.env.no_proxy;

mkdirSync(path.join(process.cwd(), "reports", "e2e", "security"), { recursive: true });

export default defineConfig({
  testDir: "./tests/security",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 900_000,
  reporter: [
    ["list", {}],
    ["json", { outputFile: "reports/e2e/security/results.json" }],
  ],
  use: {
    baseURL: zapTarget(),
    proxy: {
      server: process.env.ZAP_PROXY ?? "http://127.0.0.1:9200",
      bypass: "",
    },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
  projects: [
    {
      name: "zap-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
  ],
  webServer: {
    command:
      "mkdir -p test-results && cp app/databases/hoodbinadel test-results/e2e-db.sqlite && pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { ...TEST_ENV, PORT: "3000", NO_PROXY: "", no_proxy: "" },
  },
});
