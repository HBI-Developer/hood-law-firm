import { dismissDisclaimer, expect, gotoMobile, test } from "../fixtures";
import { firstArticleSlug } from "../helpers/data";
import { mockSubmission } from "../helpers/mocks";
import { waitForZap, writeSecurityReport, type ZapAlert, zap, zapTarget } from "../helpers/zap";

const BASE = zapTarget();
const ESCAPED_BASE = BASE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SESSION = `hood-e2e-${Date.now()}`;
const CONTEXT = "hood-e2e";
let allAlerts: ZapAlert[] = [];

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  await zap.version();
  await zap.newSession(SESSION);
  await zap.clearAlerts();
  await zap.setMode("attack");
  await zap.newContext(CONTEXT);
  await zap.setScope(
    CONTEXT,
    [`${ESCAPED_BASE}.*`],
    ["(__vite_ping|/@vite/|/@react-refresh/|\\.(js|css|map|png|svg|woff2|ico)(\\?|$))"],
  );
  await zap.setContextInScope(CONTEXT);
});

test("ZAP API is reachable", async () => {
  const version = await zap.version();
  expect(version.version).toMatch(/^\d+\./);
});

test("crawl representative flows through the ZAP proxy", async ({ page }) => {
  test.setTimeout(600_000);
  for (const route of [
    "/",
    "/about",
    "/services",
    "/service/corporate",
    "/blog",
    `/article/${firstArticleSlug("en")}`,
    "/legal/privacy-policy",
  ]) {
    await gotoMobile(page, route);
    await page.evaluate(() =>
      document.querySelectorAll('[class*="z-200"]').forEach((el) => {
        el.remove();
      }),
    );
    await expect(page.locator("h1, h2").first()).toBeVisible();
  }

  await mockSubmission(page, { status: "success" });
  await gotoMobile(page, "/contact");
  await page.evaluate(() =>
    document.querySelectorAll('[class*="z-200"]').forEach((el) => {
      el.remove();
    }),
  );
  await page.getByLabel("First Name").fill("John");
  await page.getByLabel("Last Name").fill("Doe");
  await page.getByLabel(/^Email/).fill("john@example.com");
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>("input[name=phone]");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, "+971501234567");
    input?.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByLabel("Type of Service").selectOption({ index: 0 });
  await page.getByLabel("Message").fill("Security crawl consultation request.");
  await page.getByRole("button", { name: /submit/i }).click();
  await expect(page.getByText("Successfully Sent")).toBeVisible({ timeout: 15_000 });

  await gotoMobile(page, "/careers");
  await page.evaluate(() =>
    document.querySelectorAll('[class*="z-200"]').forEach((el) => {
      el.remove();
    }),
  );
  await dismissDisclaimer(page);
  await page
    .getByRole("button", { name: /^apply$/i })
    .first()
    .click();
  await page
    .getByRole("button", { name: /^apply$/i })
    .last()
    .click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF"),
  });
  await expect(page.getByText("cv.pdf")).toBeVisible();

  await page.waitForTimeout(3_000);
  const sites = await zap.sites();
  expect(
    sites.some((site) => site.includes(new URL(BASE).host)),
    "ZAP did not see proxied traffic",
  ).toBe(true);
});

test("spider and active-scan safe GET pages", async () => {
  test.setTimeout(1_200_000);
  const spiderId = await zap.spiderScan(`${BASE}/en`);
  await waitForZap(() => zap.spiderStatus(spiderId), 100, 300_000, "spider");

  for (const route of ["/en", "/en/blog", "/en/service/corporate", "/en/legal/privacy-policy"]) {
    const scanId = await zap.ascanScan(`${BASE}${route}`);
    await waitForZap(() => zap.ascanStatus(scanId), 100, 300_000, `active scan ${route}`);
  }

  await waitForZap(() => zap.passiveRecords(), 0, 180_000, "passive scan");
  expect(await zap.passiveRecords(), "passive scan drains to zero").toBe(0);
});

test("no high-risk ZAP alerts", async () => {
  allAlerts = await zap.alerts();
  const highRisk = allAlerts.filter((alert) =>
    ["3", "High", "Critical"].includes(alert.risk ?? ""),
  );
  expect(
    highRisk.map((alert) => `${alert.name} @ ${alert.url}`),
    "high-risk ZAP alerts found",
  ).toEqual([]);
});

test.afterAll(async () => {
  if (allAlerts.length === 0) allAlerts = await zap.alerts();
  let report: string | undefined;
  try {
    const generated = await zap.generateReport("Hood Law Firm E2E Security Scan", "html");
    report = generated.value;
  } catch {
    // A compact local report is written below.
  }
  writeSecurityReport(allAlerts, report);
  await zap.setMode("safe").catch(() => {});
});
