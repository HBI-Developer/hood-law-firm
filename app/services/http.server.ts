export interface FetchWithTimeoutOptions extends RequestInit {
  /** Per-attempt timeout in milliseconds. */
  timeoutMs?: number;
  /** Extra attempts after the first failure (429/5xx/network errors). */
  retries?: number;
  /** Base backoff in milliseconds; doubles on every retry. */
  retryDelayMs?: number;
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function runAttempt(
  url: string | URL,
  init: FetchWithTimeoutOptions,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController(),
    onCallerAbort = () =>
      // Stryker disable next-line OptionalChaining: the listener is only registered when a signal exists
      controller.abort(init.signal?.reason instanceof Error ? init.signal.reason : undefined);

  if (init.signal) {
    if (init.signal.aborted) controller.abort(init.signal.reason);
    // No { once: true }: the listener is always removed in finally below.
    else init.signal.addEventListener("abort", onCallerAbort);
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", onCallerAbort);
  }
}

/**
 * fetch() with a per-attempt timeout and bounded exponential backoff.
 * Only transient failures are retried: network errors, 429 and 5xx.
 * Callers that must not duplicate a side-effecting request should pass
 * retries: 0 (the default).
 */
export async function fetchWithTimeout(
  url: string | URL,
  init: FetchWithTimeoutOptions = {},
): Promise<Response> {
  const { timeoutMs = 5_000, retries = 0, retryDelayMs = 250, ...requestInit } = init;

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await runAttempt(url, requestInit, timeoutMs),
        retryable = response.status === 429 || response.status >= 500;

      if (!retryable || attempt >= retries) return response;
    } catch (error) {
      if (
        attempt >= retries ||
        (requestInit.signal?.aborted && error instanceof Error && error.name === "AbortError")
      ) {
        throw error;
      }
    }

    await delay(retryDelayMs * 2 ** attempt);
  }
}

/**
 * Bound a promise that cannot be aborted (e.g. a vendor SDK call).
 * The underlying operation may still finish in the background, so callers
 * must only use this where a late completion is harmless.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> {
  // Assigned synchronously by the Promise executor below.
  let timer!: ReturnType<typeof setTimeout>;

  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${timeoutMs}ms`)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
