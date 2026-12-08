import { expect, test } from "@playwright/test";

/**
 * Direct security-header assertions on document responses.
 * Runs inside the ZAP config (production build on :3000) but only checks
 * the origin's own headers; ZAP passive rules in zap.spec.ts cover the rest.
 */
const DOCUMENTS = ["/en", "/en/blog", "/en/contact", "/en/careers", "/ar"] as const;

for (const route of DOCUMENTS) {
  test(`security headers on ${route}`, async ({ request }) => {
    const response = await request.get(route);
    expect(response.status(), `unexpected status for ${route}`).toBeLessThan(400);

    const headers = response.headers();
    const problems: string[] = [];
    if (!headers["content-security-policy"]) problems.push("missing Content-Security-Policy");
    if ((headers["x-content-type-options"] ?? "").toLowerCase() !== "nosniff") {
      problems.push(`X-Content-Type-Options=${headers["x-content-type-options"] ?? "missing"}`);
    }
    const framed = headers["x-frame-options"] ?? headers["content-security-policy"] ?? "";
    if (!/frame-ancestors|DENY|SAMEORIGIN/i.test(framed)) {
      problems.push("missing anti-clickjacking protection (X-Frame-Options / frame-ancestors)");
    }
    if (!headers["referrer-policy"]) problems.push("missing Referrer-Policy");

    expect(problems, `header gaps on ${route}`).toEqual([]);
  });
}

test("session cookies are HttpOnly when set", async ({ request }) => {
  const response = await request.get("/en");
  const setCookie = response.headers()["set-cookie"] ?? "";
  const cookies = setCookie ? setCookie.split(/,(?=[^;]+?=)/) : [];
  const offenders = cookies.filter(
    (cookie) => /(locale|viewed)/i.test(cookie) && !/httponly/i.test(cookie),
  );
  expect(offenders, "non-HttpOnly session cookies").toEqual([]);
});
