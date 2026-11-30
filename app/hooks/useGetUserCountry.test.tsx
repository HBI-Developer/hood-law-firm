import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGetUserCountry } from "./useGetUserCountry";

const CACHE_KEY = "user_country_code";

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
    const fetchMock = mockFetch({});

    const { result } = renderHook(() => useGetUserCountry());

    expect(result.current).toBe("EG");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches, stores, and returns a two-letter country code", async () => {
    const fetchMock = mockFetch({
      ok: true,
      json: async () => ({ country_code: "DE" }),
    });

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(result.current).toBe("DE"));
    expect(fetchMock).toHaveBeenCalledWith("https://ipapi.co/json/");
    expect(sessionStorage.getItem(CACHE_KEY)).toBe("DE");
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

  it("keeps the default and warns when the request rejects", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { result } = renderHook(() => useGetUserCountry());

    await waitFor(() => expect(warn).toHaveBeenCalled());
    expect(result.current).toBe("SD");
  });
});
