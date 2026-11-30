import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";

/**
 * Article views are written by the loader, so E2E runs must never touch the
 * tracked development database. A fresh copy is prepared at config load time.
 */
export const TEST_DB_PATH = path.join(process.cwd(), "test-results", "e2e-db.sqlite");

export function prepareTestDatabase() {
  mkdirSync(path.dirname(TEST_DB_PATH), { recursive: true });
  copyFileSync(path.join(process.cwd(), "app", "databases", "hoodbinadel"), TEST_DB_PATH);
}

/** Site key is required for GoogleReCaptchaProvider to inject its script. */
export const TEST_ENV = {
  VITE_SITE_API: "playwright-test-site-key",
  DATABASE_PATH: TEST_DB_PATH,
};
