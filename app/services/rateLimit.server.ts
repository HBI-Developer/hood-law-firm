export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the current window frees a slot (0 when allowed). */
  retryAfterSeconds: number;
}

interface Window {
  timestamps: number[];
}

const MAX_TRACKED_KEYS = 10_000;

/**
 * In-memory fixed-window limiter. State lives in this process only, so the
 * effective limit is per instance; that is an accepted trade-off for the
 * current single-instance deployments.
 */
export class RateLimiter {
  private readonly windows = new Map<string, Window>();

  consume(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
    this.prune(now, windowMs);

    let window = this.windows.get(key);
    if (!window) {
      // Stryker disable next-line ArrayDeclaration: the cutoff filter below always drops a seeded non-numeric entry
      window = { timestamps: [] };
      this.windows.set(key, window);
    }

    const cutoff = now - windowMs;
    window.timestamps = window.timestamps.filter((timestamp) => timestamp > cutoff);

    if (window.timestamps.length >= limit) {
      const oldest = window.timestamps[0] ?? now;
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
      };
    }

    window.timestamps.push(now);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  reset(): void {
    this.windows.clear();
  }

  private prune(now: number, windowMs: number): void {
    if (this.windows.size <= MAX_TRACKED_KEYS) return;

    const cutoff = now - windowMs;
    for (const [key, window] of this.windows) {
      if (window.timestamps.every((timestamp) => timestamp <= cutoff)) {
        this.windows.delete(key);
      }
    }
  }
}

export const submissionRateLimiter = new RateLimiter();

/** Best-effort client IP from the headers set by the hosting platform. */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers?.get("x-forwarded-for");
  if (forwardedFor) {
    // Stryker disable next-line OptionalChaining: split(",") always yields at least one element
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  return request.headers?.get("cf-connecting-ip") ?? request.headers?.get("x-real-ip") ?? "unknown";
}
