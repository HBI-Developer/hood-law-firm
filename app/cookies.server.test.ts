import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function loadCookies(env: { production?: boolean; secret?: string }) {
  vi.stubEnv("NODE_ENV", env.production ? "production" : "test");
  vi.stubEnv("VIEWED_COOKIE_SECRET", env.secret ?? "");
  return import("./cookies.server");
}

describe("cookies.server (development, no secret)", () => {
  it("signs viewed articles with the dev fallback secret", async () => {
    const { viewedArticlesCookie, viewedArticlesTrackingEnabled } = await loadCookies({});

    expect(viewedArticlesTrackingEnabled).toBe(true);
    expect(viewedArticlesCookie.isSigned).toBe(true);

    const serialized = await viewedArticlesCookie.serialize(["first-post"]);
    expect(serialized).toContain("Path=/");
    expect(serialized).toContain("SameSite=Lax");
    expect(serialized).toContain("HttpOnly");
    expect(serialized).toContain("Max-Age=86400");
    expect(await viewedArticlesCookie.parse(serialized.split(";")[0])).toEqual(["first-post"]);
  });

  it("does not mark cookies Secure outside production", async () => {
    const { localeCookie } = await loadCookies({});
    const serialized = await localeCookie.serialize("ar");

    expect(serialized).toContain("Path=/");
    expect(serialized).toContain("SameSite=Lax");
    expect(serialized).toContain("HttpOnly");
    expect(serialized).toContain("Max-Age=31536000");
    expect(serialized).not.toContain("Secure");
  });

  it("round-trips the locale cookie", async () => {
    const { localeCookie } = await loadCookies({});
    const serialized = await localeCookie.serialize("ar");

    expect(await localeCookie.parse(serialized.split(";")[0])).toBe("ar");
    expect(await localeCookie.parse(null)).toBeNull();
  });

  it("accepts the legacy unsigned viewed-articles cookie", async () => {
    const { legacyViewedArticlesCookie } = await loadCookies({});
    const serialized = await legacyViewedArticlesCookie.serialize(["old-post"]);

    expect(legacyViewedArticlesCookie.isSigned).toBe(false);
    expect(serialized).toContain("Path=/");
    expect(serialized).toContain("SameSite=Lax");
    expect(serialized).toContain("HttpOnly");
    expect(serialized).toContain("Max-Age=86400");
    expect(await legacyViewedArticlesCookie.parse(serialized.split(";")[0])).toEqual(["old-post"]);
  });

  it("does not warn about the missing secret outside production", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    await loadCookies({});

    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe("cookies.server (explicit secret)", () => {
  it("signs with the configured secret and rejects foreign signatures", async () => {
    const first = await loadCookies({ secret: "secret-one" });
    const serialized = await first.viewedArticlesCookie.serialize(["post-a"]);

    expect(first.viewedArticlesTrackingEnabled).toBe(true);
    expect(await first.viewedArticlesCookie.parse(serialized.split(";")[0])).toEqual(["post-a"]);

    vi.resetModules();
    const second = await loadCookies({ secret: "secret-two" });
    expect(await second.viewedArticlesCookie.parse(serialized.split(";")[0])).toBeNull();
  });

  it("uses the configured secret in development too", async () => {
    const { viewedArticlesCookie } = await loadCookies({ secret: "dev-secret" });
    const serialized = await viewedArticlesCookie.serialize(["post-b"]);

    expect(serialized).not.toContain("Secure");
    expect(await viewedArticlesCookie.parse(serialized.split(";")[0])).toEqual(["post-b"]);
  });
});

describe("cookies.server (production)", () => {
  it("marks cookies Secure and signs with the secret", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const { localeCookie, viewedArticlesCookie, viewedArticlesTrackingEnabled } = await loadCookies(
      { production: true, secret: "prod-secret" },
    );

    expect(consoleError).not.toHaveBeenCalled();
    expect(viewedArticlesTrackingEnabled).toBe(true);

    const locale = await localeCookie.serialize("en"),
      viewed = await viewedArticlesCookie.serialize(["post-c"]);

    expect(locale).toContain("Secure");
    expect(viewed).toContain("Secure");
    expect(viewed).toContain("Max-Age=86400");
    expect(await viewedArticlesCookie.parse(viewed.split(";")[0])).toEqual(["post-c"]);
  });

  it("disables tracking and warns loudly when the secret is missing", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const { viewedArticlesCookie, viewedArticlesTrackingEnabled } = await loadCookies({
      production: true,
    });

    expect(consoleError).toHaveBeenCalledWith(
      "Critical: VIEWED_COOKIE_SECRET is missing; article view tracking is disabled.",
    );
    expect(viewedArticlesTrackingEnabled).toBe(false);
    expect(viewedArticlesCookie.isSigned).toBe(false);
  });
});
