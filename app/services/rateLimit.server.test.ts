import { describe, expect, it, vi } from "vitest";
import { getClientIp, RateLimiter } from "./rateLimit.server";

describe("RateLimiter", () => {
  it("allows up to the limit inside the window, then blocks", () => {
    const limiter = new RateLimiter(),
      now = 100_000;

    expect(limiter.consume("ip", 2, 60_000, now).allowed).toBe(true);
    expect(limiter.consume("ip", 2, 60_000, now + 1_000).allowed).toBe(true);

    const blocked = limiter.consume("ip", 2, 60_000, now + 2_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("forgets entries after the window passes and on reset", () => {
    const limiter = new RateLimiter(),
      now = 100_000;

    limiter.consume("ip", 1, 60_000, now);
    expect(limiter.consume("ip", 1, 60_000, now + 60_001).allowed).toBe(true);

    limiter.reset();
    expect(limiter.consume("ip", 1, 60_000, now).allowed).toBe(true);
  });

  it("tracks keys independently", () => {
    const limiter = new RateLimiter();

    limiter.consume("a", 1, 60_000, 0);
    expect(limiter.consume("a", 1, 60_000, 0).allowed).toBe(false);
    expect(limiter.consume("b", 1, 60_000, 0).allowed).toBe(true);
  });

  it("drops timestamps exactly at the window cutoff", () => {
    const limiter = new RateLimiter();

    limiter.consume("ip", 1, 1_000, 2_000);
    // cutoff == 2000 at t=3000: the t=2000 entry is no longer > cutoff.
    expect(limiter.consume("ip", 1, 1_000, 3_000).allowed).toBe(true);
  });

  it("reports an exact ceil-rounded retry delay, floored at one second", () => {
    const limiter = new RateLimiter();

    limiter.consume("ip", 1, 10_000, 0);
    expect(limiter.consume("ip", 1, 10_000, 1_500)).toEqual({
      allowed: false,
      retryAfterSeconds: 9,
    });
    expect(limiter.consume("ip", 1, 10_000, 9_500).retryAfterSeconds).toBe(1);
    expect(limiter.consume("ip", 1, 10_000, 9_999).retryAfterSeconds).toBe(1);
  });

  it("blocks everything when the limit is zero", () => {
    const limiter = new RateLimiter();

    expect(limiter.consume("ip", 0, 60_000, 123_456)).toEqual({
      allowed: false,
      retryAfterSeconds: 60,
    });
  });

  it("uses Date.now() when no timestamp is supplied", () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(50_000);
    const limiter = new RateLimiter();

    expect(limiter.consume("ip", 1, 60_000).allowed).toBe(true);
    expect(limiter.consume("ip", 1, 60_000).allowed).toBe(false);
    nowSpy.mockRestore();
  });

  it("prunes expired keys once more than 10,000 keys are tracked", () => {
    const limiter = new RateLimiter(),
      windows = (limiter as unknown as { windows: Map<string, unknown> }).windows;

    for (let i = 0; i < 10_000; i++) {
      limiter.consume(`old-${i}`, 1, 1_000, 0);
    }
    limiter.consume("fresh", 1, 1_000, 1_500);
    expect(windows.size).toBe(10_001);

    // This consume prunes: every t=0 key is <= cutoff (2000-1000).
    limiter.consume("trigger", 1, 1_000, 2_000);

    expect(windows.has("fresh")).toBe(true);
    expect(windows.has("trigger")).toBe(true);
    expect(windows.has("old-0")).toBe(false);
    expect(windows.size).toBe(2);
  });

  it("prunes only keys whose every timestamp is expired, boundary included", () => {
    const limiter = new RateLimiter(),
      windows = (limiter as unknown as { windows: Map<string, unknown> }).windows;

    limiter.consume("mixed", 2, 1_000, 900);
    limiter.consume("mixed", 2, 1_000, 1_500);
    limiter.consume("edge", 1, 1_000, 1_000);
    for (let i = 0; i < 9_999; i++) {
      limiter.consume(`old-${i}`, 1, 1_000, 0);
    }
    // 10,001 keys are tracked now. At t=2000 (cutoff 1000) this consume
    // prunes: edge's only stamp sits exactly on the cutoff and prunes, the
    // old keys prune, and mixed survives on its live t=1500 stamp.
    limiter.consume("trigger", 1, 1_000, 2_000);

    expect(windows.has("mixed")).toBe(true);
    expect(windows.has("edge")).toBe(false);
    expect(windows.has("old-0")).toBe(false);
    expect(windows.has("trigger")).toBe(true);
  });

  it("does not prune at exactly 10,000 tracked keys", () => {
    const limiter = new RateLimiter(),
      windows = (limiter as unknown as { windows: Map<string, unknown> }).windows;

    for (let i = 0; i < 10_000; i++) {
      limiter.consume(`old-${i}`, 1, 1_000, 0);
    }
    limiter.consume("new", 1, 1_000, 5_000);

    expect(windows.size).toBe(10_001);
    expect(windows.has("old-0")).toBe(true);
  });
});

describe("getClientIp", () => {
  function request(headers: Record<string, string>) {
    return { headers: new Headers(headers) } as Request;
  }

  it("prefers the first forwarded address", () => {
    expect(getClientIp(request({ "x-forwarded-for": "203.0.113.1, 70.41.3.18" }))).toBe(
      "203.0.113.1",
    );
  });

  it("falls back to platform headers, then unknown", () => {
    expect(getClientIp(request({ "cf-connecting-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(getClientIp(request({ "x-real-ip": "198.51.100.3" }))).toBe("198.51.100.3");
    expect(getClientIp(request({}))).toBe("unknown");
  });

  it("trims whitespace around the first forwarded address", () => {
    expect(getClientIp(request({ "x-forwarded-for": "  203.0.113.9  , 70.41.3.18" }))).toBe(
      "203.0.113.9",
    );
    expect(getClientIp(request({ "x-forwarded-for": "203.0.113.9" }))).toBe("203.0.113.9");
  });

  it("skips an empty first forwarded address", () => {
    expect(
      getClientIp(
        request({ "x-forwarded-for": ", 203.0.113.1", "cf-connecting-ip": "198.51.100.2" }),
      ),
    ).toBe("198.51.100.2");
    expect(getClientIp(request({ "x-forwarded-for": "   ", "x-real-ip": "198.51.100.3" }))).toBe(
      "198.51.100.3",
    );
  });

  it("prefers cf-connecting-ip over x-real-ip", () => {
    expect(
      getClientIp(request({ "cf-connecting-ip": "198.51.100.2", "x-real-ip": "198.51.100.3" })),
    ).toBe("198.51.100.2");
  });

  it("returns unknown when the request has no headers object", () => {
    expect(getClientIp({} as Request)).toBe("unknown");
  });
});
