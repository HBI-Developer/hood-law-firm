import { renderHook } from "@testing-library/react";
import type { EmblaCarouselType } from "embla-carousel";
import { describe, expect, it, vi } from "vitest";
import { useEmblaWheel } from "./useEmblaWheel";

function createApi(root: HTMLElement) {
  return {
    rootNode: () => root,
    scrollNext: vi.fn(),
    scrollPrev: vi.fn(),
  } as unknown as EmblaCarouselType;
}

function wheel(root: HTMLElement, deltaX: number, deltaY: number) {
  const event = new WheelEvent("wheel", { deltaX, deltaY, cancelable: true });
  root.dispatchEvent(event);
  return event;
}

describe("useEmblaWheel", () => {
  it("prefers deltaX, falling back to deltaY", () => {
    const root = document.createElement("div");
    const api = createApi(root);
    const { unmount } = renderHook(() => useEmblaWheel(api, "prefer-x"));

    expect(wheel(root, 0, 30).defaultPrevented).toBe(true);
    expect(api.scrollNext).toHaveBeenCalledTimes(1);

    wheel(root, -30, 10);
    expect(api.scrollPrev).toHaveBeenCalledTimes(1);

    wheel(root, 0, 0);
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
    expect(api.scrollPrev).toHaveBeenCalledTimes(1);

    unmount();
    wheel(root, 0, 30);
    expect(api.scrollNext).toHaveBeenCalledTimes(1);
  });

  it("does nothing without an Embla api", () => {
    expect(() => renderHook(() => useEmblaWheel(undefined, "prefer-x"))).not.toThrow();
  });

  it("ignores equal horizontal and vertical deltas in horizontal-only mode", () => {
    const root = document.createElement("div");
    const api = createApi(root);
    renderHook(() => useEmblaWheel(api, "horizontal-only"));

    const equal = wheel(root, 40, 40);

    expect(equal.defaultPrevented).toBe(false);
    expect(api.scrollNext).not.toHaveBeenCalled();
    expect(api.scrollPrev).not.toHaveBeenCalled();
  });

  it("rebinds the wheel handler when the mode changes", () => {
    const root = document.createElement("div");
    const api = createApi(root);
    const { rerender } = renderHook(
      ({ mode }: { mode: "prefer-x" | "horizontal-only" }) => useEmblaWheel(api, mode),
      { initialProps: { mode: "prefer-x" } },
    );

    rerender({ mode: "horizontal-only" });
    wheel(root, 10, 40);

    expect(api.scrollNext).not.toHaveBeenCalled();
  });

  it("registers a non-passive wheel listener", () => {
    const root = document.createElement("div");
    const add = vi.spyOn(root, "addEventListener");
    const api = createApi(root);

    const { unmount } = renderHook(() => useEmblaWheel(api, "prefer-x"));

    expect(add).toHaveBeenCalledWith("wheel", expect.any(Function), { passive: false });
    unmount();
  });

  it("ignores vertical gestures in horizontal-only mode", () => {
    const root = document.createElement("div");
    const api = createApi(root);
    renderHook(() => useEmblaWheel(api, "horizontal-only"));

    const vertical = wheel(root, 10, 40);
    expect(vertical.defaultPrevented).toBe(false);
    expect(api.scrollNext).not.toHaveBeenCalled();
    expect(api.scrollPrev).not.toHaveBeenCalled();

    wheel(root, 40, 10);
    expect(api.scrollNext).toHaveBeenCalledTimes(1);

    wheel(root, -40, 10);
    expect(api.scrollPrev).toHaveBeenCalledTimes(1);
  });
});
