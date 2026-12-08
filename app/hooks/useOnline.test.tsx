import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useOnline } from "./useOnline";

function OnlineProbe() {
  const isOnline = useOnline();
  return <span>{String(isOnline)}</span>;
}

function setOnLine(value: boolean | undefined) {
  Object.defineProperty(navigator, "onLine", { value, configurable: true });
}

describe("useOnline", () => {
  afterEach(() => {
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
  });

  it("reflects online/offline events", () => {
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);

    act(() => {
      Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current).toBe(false);

    act(() => {
      Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current).toBe(true);
  });

  it("assumes online on the server regardless of the client snapshot", () => {
    setOnLine(false);

    expect(renderToString(<OnlineProbe />)).toContain("true");
  });

  it("treats a missing onLine value as online", () => {
    setOnLine(undefined);

    const { result } = renderHook(() => useOnline());

    expect(result.current).toBe(true);
  });

  it("settles rapid toggles on the last event", () => {
    const { result } = renderHook(() => useOnline());

    act(() => {
      setOnLine(false);
      window.dispatchEvent(new Event("offline"));
      setOnLine(true);
      window.dispatchEvent(new Event("online"));
      setOnLine(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current).toBe(false);

    act(() => {
      setOnLine(true);
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current).toBe(true);
  });

  it("updates every subscriber and stops updating unmounted ones", () => {
    const first = renderHook(() => useOnline()),
      second = renderHook(() => useOnline());

    act(() => {
      setOnLine(false);
      window.dispatchEvent(new Event("offline"));
    });
    expect(first.result.current).toBe(false);
    expect(second.result.current).toBe(false);

    first.unmount();

    act(() => {
      setOnLine(true);
      window.dispatchEvent(new Event("online"));
    });
    expect(second.result.current).toBe(true);
    expect(first.result.current).toBe(false);
  });

  it("unsubscribes listeners on unmount", () => {
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useOnline());
    unmount();
    expect(removeSpy).toHaveBeenCalledWith("online", expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith("offline", expect.any(Function));
    removeSpy.mockRestore();
  });
});
