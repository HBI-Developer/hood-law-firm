import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGetUserCountry } from "./useGetUserCountry";

const CACHE_KEY = "user_country_code",
  CACHE_EXPIRES_KEY = "user_country_code_expires_at";

function mockFetch(response: Partial<Response>) {
  const fetchMock = vi.fn().mockResolvedValue(response as Response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("useGetUserCountry", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses a cached country without fetching", () => {
    sessionStorage.setItem(CACHE_KEY, "EG");
    sessionStorage.setItem(CACHE_EXPIRES_KEY, String(Date.now() + 60_000));
    const fetchMock = mockFetch({});

    const { result } = renderHook(() => useGetUserCountry());

    expect(result.current).toBe("EG");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refetches when the cached country has expired", async () => {
    sessionStorage.setItem(CACHE_KEY, "EG");
    sessionStorage.setItem(CACHE_EXPIRES_KEY, String(Date.now() - 60_000));
    const fetchMock = mockFetch({
      ok: true,
      json: async () => ({ country_code: "DE" }),
    });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(result.current).toBe("DE"));
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(sessionStorage.getItem(CACHE_KEY)).toBe("DE");
    expect(Number(sessionStorage.getItem(CACHE_EXPIRES_KEY))).toBeGreaterThan(Date.now());
  });

  it("fetches, stores, and returns a two-letter country code", async () => {
    const fetchMock = mockFetch({
      ok: true,
      json: async () => ({ country_code: "DE" }),
    });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(result.current).toBe("DE"));
    expect(fetchMock).toHaveBeenCalledWith("https://ipapi.co/json/", {
      signal: expect.any(AbortSignal),
    });
    expect(sessionStorage.getItem(CACHE_KEY)).toBe("DE");
    expect(Number(sessionStorage.getItem(CACHE_EXPIRES_KEY))).toBeGreaterThan(Date.now());
  });

  it("ignores malformed country codes and does not cache them", async () => {
    let resolveJson: (value: { country_code: string }) => void = () => {};
    const json = vi.fn(
      () =>
        new Promise<{ country_code: string }>((resolve) => {
          resolveJson = resolve;
        }),
    );
    mockFetch({ ok: true, json });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(json).toHaveBeenCalledOnce());
    await act(async () => {
      resolveJson({ country_code: "USA" });
    });

    expect(result.current).toBe("SD");
    expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
  });

  it("ignores non-string country codes even when they have length two", async () => {
    const json = vi.fn(async () => ({ country_code: ["D", "E"] }));
    mockFetch({ ok: true, json });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(json).toHaveBeenCalledOnce());
    await act(async () => {});

    expect(result.current).toBe("SD");
    expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
  });

  it("keeps the default and warns on a failed response", async () => {
    mockFetch({ ok: false, json: async () => ({ country_code: "DE" }) });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(warn).toHaveBeenCalledWith(
      "Failed to detect user country, using default:",
      new Error("Failed to fetch country"),
    );
    expect(result.current).toBe("SD");
    expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
  });

  it("aborts an in-flight request on unmount and ignores its result", async () => {
    let resolveJson: (value: { country_code: string }) => void = () => {};
    const json = vi.fn(
      () =>
        new Promise<{ country_code: string }>((resolve) => {
          resolveJson = resolve;
        }),
    );
    const fetchMock = mockFetch({ ok: true, json });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { unmount } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(json).toHaveBeenCalledOnce());
    const signal = fetchMock.mock.calls[0][1].signal as AbortSignal;

    unmount();
    expect(signal.aborted).toBe(true);

    await act(async () => {
      resolveJson({ country_code: "DE" });
    });

    expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("does not refetch when the hook rerenders", async () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    rerender();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("does not warn when an in-flight request rejects after unmount", async () => {
    let rejectFetch: (error: Error) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((_, reject) => {
            rejectFetch = reject;
          }),
      ),
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { unmount } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    unmount();
    await act(async () => {
      rejectFetch(new Error("offline"));
    });

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("keeps the default and warns when the request rejects", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(result.current).toBe("SD");
  });

  it("stores an expiry exactly 24 hours out", async () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    mockFetch({
      ok: true,
      json: async () => ({ country_code: "DE" }),
    });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(result.current).toBe("DE"));
    expect(sessionStorage.getItem(CACHE_EXPIRES_KEY)).toBe(String(1_000_000 + 86_400_000));
    nowSpy.mockRestore();
  });

  it("treats a cache expiring exactly now as expired", async () => {
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(5_000_000);
    sessionStorage.setItem(CACHE_KEY, "EG");
    sessionStorage.setItem(CACHE_EXPIRES_KEY, "5000000");
    const fetchMock = mockFetch({
      ok: true,
      json: async () => ({ country_code: "DE" }),
    });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(result.current).toBe("DE"));
    expect(fetchMock).toHaveBeenCalledOnce();
    nowSpy.mockRestore();
  });

  it("clears an expired cache when the refetch fails", async () => {
    sessionStorage.setItem(CACHE_KEY, "EG");
    sessionStorage.setItem(CACHE_EXPIRES_KEY, "1");
    const removeSpy = vi.spyOn(Storage.prototype, "removeItem");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(result.current).toBe("SD");
    expect(removeSpy).toHaveBeenCalledWith(CACHE_KEY);
    expect(removeSpy).toHaveBeenCalledWith(CACHE_EXPIRES_KEY);
    expect(sessionStorage.getItem(CACHE_KEY)).toBeNull();
    expect(sessionStorage.getItem(CACHE_EXPIRES_KEY)).toBeNull();
  });

  it("does not touch the cache keys when there is no cached country", async () => {
    const removeSpy = vi.spyOn(Storage.prototype, "removeItem");
    mockFetch({
      ok: true,
      json: async () => ({ country_code: "DE" }),
    });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(result.current).toBe("DE"));
    expect(removeSpy).not.toHaveBeenCalled();
  });
});
