import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Page, Route } from "@playwright/test";

/**
 * Deterministic stand-ins for every third-party dependency. All responses are
 * fulfilled locally: no API keys, no CDN latency, no provider downtime.
 * Real providers are documented as supply-chain notes in the final report.
 */

const GRECAPTCHA_STUB = `
  (() => {
    const instance = {
      ready: (callback) => callback(),
      render: () => "test-recaptcha-id",
      execute: () => Promise.resolve("test-recaptcha-token"),
    };
    window.grecaptcha = instance;
    if (!window.___grecaptcha_cfg) window.___grecaptcha_cfg = {};
  })();
`;

const ICON_BODY =
  '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>';

const jsonHeaders = { "access-control-allow-origin": "*" };

function iconResponse(route: Route) {
  const url = new URL(route.request().url());
  const prefix = url.pathname.replace(/^\//, "").replace(/\.json$/, "");
  const names = (url.searchParams.get("icons") || "").split(",").filter(Boolean);

  return route.fulfill({
    status: 200,
    contentType: "application/json",
    headers: jsonHeaders,
    body: JSON.stringify({
      prefix,
      icons: Object.fromEntries(
        names.map((name) => [name, { body: ICON_BODY, width: 24, height: 24 }]),
      ),
      width: 24,
      height: 24,
    }),
  });
}

export interface MockOptions {
  /** Replace the reCAPTCHA script with a token-producing stub. */
  recaptcha?: boolean;
  /** Serve an empty stylesheet instead of Google Fonts. */
  fonts?: boolean;
  /** Replace the Google Maps iframe with a small local document. */
  maps?: boolean;
  /** Serve generated outline icons instead of calling api.iconify.design. */
  icons?: boolean;
}

export async function mockExternalServices(
  page: Page,
  { recaptcha = true, fonts = true, maps = true, icons = true }: MockOptions = {},
) {
  // Pin the phone input's default country so it cannot change mid-interaction.
  await page.addInitScript(() => sessionStorage.setItem("user_country_code", "AE"));
  await page.route("https://ipapi.co/json/", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ country_code: "AE" }),
    }),
  );

  if (recaptcha) {
    await page.route(/www\.(google\.com|recaptcha\.net)\/recaptcha\/.*/, (route) =>
      route.fulfill({ status: 200, contentType: "application/javascript", body: GRECAPTCHA_STUB }),
    );
  }

  if (fonts) {
    await page.route("https://fonts.googleapis.com/**", (route) =>
      route.fulfill({ status: 200, contentType: "text/css", body: "/* stubbed for tests */" }),
    );
    await page.route("https://fonts.gstatic.com/**", (route) => route.abort());
  }

  if (maps) {
    await page.route(/google\.(com|[a-z.]+)\/maps\/.*/, (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/html",
        body: '<!doctype html><html><body style="margin:0;background:#eef"><p>Map stub</p></body></html>',
      }),
    );
    await page.route("https://maps.app.goo.gl/**", (route) => route.abort());
  }

  if (icons) {
    await page.route("https://api.iconify.design/**", iconResponse);
    await page.route("https://api.simplesvg.com/**", iconResponse);
    await page.route("https://api.unisvg.com/**", iconResponse);
  }

  // Images and media from CDNs: local placeholders keep the image-load monitor
  // from hanging and make screenshots deterministic.
  const placeholder =
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="100%" height="100%" fill="#d9d4c7"/><circle cx="600" cy="400" r="180" fill="#a89f88"/></svg>';
  await page.route(/https?:\/\/(images|plus)\.unsplash\.com\/.*/, (route) =>
    route.fulfill({ status: 200, contentType: "image/svg+xml", body: placeholder }),
  );
  await page.route("https://api.qrserver.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/svg+xml", body: placeholder }),
  );
  await page.route("https://ftp.osuosl.org/**", (route) => route.abort());
}

export interface SubmissionResponse {
  status:
    | "success"
    | "server_error"
    | "bot_detected"
    | "verification_unavailable"
    | "email_error"
    | "rate_limited"
    | "payload_too_large"
    | "validation_failed";
  errors?: Record<string, string[]>;
  code?: string;
  retryAfterSeconds?: number;
  message?: string;
}

let encodeAction: ((value: unknown) => ReadableStream) | undefined;

/** React Router's single-fetch protocol wraps action results in turbo-stream. */
async function encodeSingleFetchResult(value: unknown) {
  if (!encodeAction) {
    const require = createRequire(path.join(process.cwd(), "package.json"));
    const packageRoot = path.dirname(require.resolve("react-router/package.json"));
    const mode = process.env.NODE_ENV === "production" ? "production" : "development";
    const modulePath = path.join(
      packageRoot,
      "dist",
      mode,
      "vendor",
      "turbo-stream-v2",
      "turbo-stream.js",
    );
    const module = (await import(pathToFileURL(modulePath).href)) as {
      encode: (input: unknown) => ReadableStream;
    };
    encodeAction = module.encode;
  }
  return new Response(encodeAction({ data: value })).text();
}

/**
 * Intercepts the react-router action POST while leaving document GETs alone.
 * Server-side validation is covered by the Vitest action tests; here we verify
 * the client integration (fetcher state, feedback UI, form reset).
 */
export async function mockSubmission(page: Page, response?: SubmissionResponse, statusCode = 200) {
  const effectiveResponse = response ?? { status: "success" };
  await page.route(/\/\w\w\/(contact|careers)(\/\d+)?(\.data)?$/, async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const body = await encodeSingleFetchResult(effectiveResponse);
    return route.fulfill({
      status: statusCode,
      contentType: "text/x-script",
      headers: { "X-Remix-Response": "yes" },
      body,
    });
  });
}
