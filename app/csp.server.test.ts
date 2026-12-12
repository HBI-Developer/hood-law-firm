import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { CRITICAL_CSS } from "./critical-css";
import { buildContentSecurityPolicy, CSP_STYLE_HASH, createCspNonce } from "./csp.server";

describe("buildContentSecurityPolicy", () => {
  it("hashes the exact critical CSS inlined in <head>", () => {
    const expected = createHash("sha256").update(CRITICAL_CSS).digest("base64");
    expect(CSP_STYLE_HASH).toBe(expected);
  });

  it("uses a per-request nonce and strict-dynamic in production, without unsafe-eval/inline", () => {
    const nonce = createCspNonce();
    const policy = buildContentSecurityPolicy(nonce, CSP_STYLE_HASH, false);

    expect(policy).toContain(`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`);
    expect(policy).toContain(`style-src-elem 'self' 'sha256-${CSP_STYLE_HASH}'`);
    expect(policy).toContain("style-src-attr 'unsafe-inline'");
    expect(policy).not.toContain("'unsafe-eval'");
    expect(policy).not.toContain(`script-src 'self' 'nonce-${nonce}' 'unsafe-inline'`);
  });

  it("allows 'unsafe-eval' only in dev", () => {
    expect(buildContentSecurityPolicy("abc", CSP_STYLE_HASH, true)).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy("abc", CSP_STYLE_HASH, false)).not.toContain("'unsafe-eval'");
  });

  it("falls back to 'unsafe-inline' when nonce/hash are missing (error pages)", () => {
    const policy = buildContentSecurityPolicy(null, null, false);
    expect(policy).toContain("script-src 'self' 'unsafe-inline'");
    expect(policy).not.toContain("'strict-dynamic'");
    expect(policy).toContain("style-src-elem 'self' 'unsafe-inline'");
  });

  it("builds the exact dev policy", () => {
    expect(buildContentSecurityPolicy("abc", CSP_STYLE_HASH, true)).toBe(
      "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com https://plus.unsplash.com https://purecatamphetamine.github.io https://api.qrserver.com; font-src 'self'; connect-src 'self' https://ipapi.co https://www.google.com; frame-src https://www.google.com https://maps.google.com https://archive.org https://drive.google.com; media-src 'self' https://ftp.osuosl.org https://archive.org https://*.archive.org https://drive.usercontent.google.com https://drive.google.com",
    );
  });

  it("builds the exact production policies for every nonce/hash combination", () => {
    const libHashes =
        "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=' 'sha256-StEaX+se6YS7pqjzrzMIA0KaX9zF/8zAhvQXZAe5epY=' 'sha256-38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o='",
      tail =
        "style-src-attr 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com https://plus.unsplash.com https://purecatamphetamine.github.io https://api.qrserver.com; font-src 'self'; connect-src 'self' https://ipapi.co https://www.google.com; frame-src https://www.google.com https://maps.google.com https://archive.org https://drive.google.com; media-src 'self' https://ftp.osuosl.org https://archive.org https://*.archive.org https://drive.usercontent.google.com https://drive.google.com",
      prod = (scriptSrc: string, styleElemSrc: string) =>
        `default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src ${scriptSrc}; style-src 'self'; style-src-elem ${styleElemSrc}; ${tail}`;

    expect(buildContentSecurityPolicy("nonce-1", "HASH", false)).toBe(
      prod(
        "'self' 'nonce-nonce-1' 'strict-dynamic' https://www.google.com https://www.gstatic.com",
        `'self' 'sha256-HASH' ${libHashes}`,
      ),
    );
    expect(buildContentSecurityPolicy(null, "HASH", false)).toBe(
      prod(
        "'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com",
        `'self' 'sha256-HASH' ${libHashes}`,
      ),
    );
    expect(buildContentSecurityPolicy("nonce-1", null, false)).toBe(
      prod(
        "'self' 'nonce-nonce-1' 'strict-dynamic' https://www.google.com https://www.gstatic.com",
        `'self' 'unsafe-inline' ${libHashes}`,
      ),
    );
    expect(buildContentSecurityPolicy(null, null, false)).toBe(
      prod(
        "'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com",
        `'self' 'unsafe-inline' ${libHashes}`,
      ),
    );
    // An empty-string nonce is falsy and takes the error-page fallback.
    expect(buildContentSecurityPolicy("", "HASH", false)).toBe(
      prod(
        "'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com",
        `'self' 'sha256-HASH' ${libHashes}`,
      ),
    );
  });

  it("defaults the dev flag from NODE_ENV when not passed", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(buildContentSecurityPolicy("n", "h")).toContain("'nonce-n'");
    expect(buildContentSecurityPolicy("n", "h")).not.toContain("'unsafe-eval'");

    vi.stubEnv("NODE_ENV", "test");
    expect(buildContentSecurityPolicy("n", "h")).toContain("'unsafe-eval'");
  });

  it("generates 128-bit base64 nonces", () => {
    expect(createCspNonce()).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(createCspNonce()).not.toBe(createCspNonce());
  });
});
