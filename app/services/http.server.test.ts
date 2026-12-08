import { getEventListeners } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithTimeout, withTimeout } from "./http.server";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchWithTimeout", () => {
  it("retries transient 5xx responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 500 })
      .mockResolvedValueOnce({ status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchWithTimeout("https://example.com", {
      retries: 2,
      retryDelayMs: 1,
    });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-transient responses by default", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 404 });
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchWithTimeout("https://example.com");

    expect(response.status).toBe(404);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("aborts an attempt that exceeds the timeout", async () => {
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchWithTimeout("https://example.com", { timeoutMs: 5 })).rejects.toThrow(
      "aborted",
    );
  });
});

describe("fetchWithTimeout (extended)", () => {
  it("retries 429 responses and reports exhaustion as a response, not a throw", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ status: 429 })
      .mockResolvedValueOnce({ status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchWithTimeout("https://example.com", {
      retries: 1,
      retryDelayMs: 1,
    });
    expect(response.status).toBe(200);

    const exhaustedMock = vi.fn().mockResolvedValue({ status: 500 });
    vi.stubGlobal("fetch", exhaustedMock);
    const exhausted = await fetchWithTimeout(new URL("https://example.com/down"), {
      retries: 1,
      retryDelayMs: 1,
    });
    expect(exhausted.status).toBe(500);
    expect(exhaustedMock).toHaveBeenCalledTimes(2);
  });

  it("retries network errors, then rethrows the last failure", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("socket reset"))
      .mockResolvedValueOnce({ status: 201 });
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchWithTimeout("https://example.com", {
      retries: 2,
      retryDelayMs: 1,
    });
    expect(response.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const failing = vi.fn().mockRejectedValue(new Error("still down"));
    vi.stubGlobal("fetch", failing);
    await expect(
      fetchWithTimeout("https://example.com", { retries: 2, retryDelayMs: 1 }),
    ).rejects.toThrow("still down");
    expect(failing).toHaveBeenCalledTimes(3);
  });

  it("retries after a per-attempt timeout when the caller did not abort", async () => {
    let calls = 0;
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      calls += 1;
      if (calls === 1) {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(Object.assign(new Error("timed out"), { name: "AbortError" })),
          );
        });
      }
      return Promise.resolve({ status: 200 } as Response);
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await fetchWithTimeout("https://example.com", {
      timeoutMs: 5,
      retries: 1,
      retryDelayMs: 1,
    });
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry when the caller aborts with an Error reason", async () => {
    const caller = new AbortController();
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const reason = init.signal?.reason;
            reject(
              Object.assign(new Error(reason instanceof Error ? reason.message : "aborted"), {
                name: "AbortError",
              }),
            );
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const pending = fetchWithTimeout("https://example.com", {
      signal: caller.signal,
      retries: 3,
      retryDelayMs: 1,
      timeoutMs: 10_000,
    });
    caller.abort(new Error("user navigated away"));

    await expect(pending).rejects.toThrow("user navigated away");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("retries a non-AbortError failure that races a caller abort", async () => {
    const caller = new AbortController();
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      if (init?.signal?.aborted) {
        return Promise.reject(Object.assign(new Error("pre-aborted"), { name: "AbortError" }));
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("network down")));
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const pending = fetchWithTimeout("https://example.com", {
      signal: caller.signal,
      retries: 1,
      retryDelayMs: 1,
      timeoutMs: 10_000,
    });
    caller.abort(new Error("stop"));

    // The non-AbortError is not the caller's AbortError, so it is retryable
    // and the second (pre-aborted) attempt is the one that surfaces.
    await expect(pending).rejects.toThrow("pre-aborted");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("backs off exponentially between retries", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("down"))
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce({ status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const startedAt = Date.now();
    const response = await fetchWithTimeout("https://example.com", {
      retries: 2,
      retryDelayMs: 100,
    });

    expect(response.status).toBe(200);
    // 100ms + 200ms of backoff must actually elapse.
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(250);
  });

  it("removes its abort listener and timer after an attempt settles", async () => {
    vi.useFakeTimers();
    const caller = new AbortController();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status: 200 } as Response));

    await fetchWithTimeout("https://example.com", { signal: caller.signal });

    expect(vi.getTimerCount()).toBe(0);
    expect(getEventListeners(caller.signal, "abort")).toHaveLength(0);
    vi.useRealTimers();
  });

  it("does not retry when the caller aborts with a non-Error reason", async () => {
    const caller = new AbortController();
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const pending = fetchWithTimeout("https://example.com", {
      signal: caller.signal,
      retries: 3,
      retryDelayMs: 1,
      timeoutMs: 1_000,
    });
    caller.abort("stop");

    await expect(pending).rejects.toThrow("aborted");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("fails fast for an already-aborted caller signal without retrying", async () => {
    const caller = new AbortController();
    caller.abort(new Error("already gone"));

    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      if (init?.signal?.aborted) {
        return Promise.reject(
          Object.assign(new Error("aborted before start"), { name: "AbortError" }),
        );
      }
      return Promise.resolve({ status: 200 } as Response);
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchWithTimeout("https://example.com", {
        signal: caller.signal,
        retries: 2,
        retryDelayMs: 1,
      }),
    ).rejects.toThrow("aborted before start");
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe("withTimeout", () => {
  it("resolves with the wrapped value", async () => {
    await expect(withTimeout(Promise.resolve("ok"), 1_000, "work")).resolves.toBe("ok");
  });

  it("rejects when the wrapped promise is too slow", async () => {
    await expect(withTimeout(new Promise(() => {}), 5, "slow work")).rejects.toThrow(
      "slow work timed out after 5ms",
    );
  });

  it("propagates an underlying rejection unchanged", async () => {
    await expect(
      withTimeout(Promise.reject(new Error("vendor exploded")), 1_000, "vendor"),
    ).rejects.toThrow("vendor exploded");
  });

  it("clears its timer when the wrapped promise settles first", async () => {
    vi.useFakeTimers();

    await expect(withTimeout(Promise.resolve("ok"), 1_000, "work")).resolves.toBe("ok");
    expect(vi.getTimerCount()).toBe(0);

    vi.useRealTimers();
  });
});
