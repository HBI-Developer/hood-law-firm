import { renderHook } from "@testing-library/react";
import type { EmblaCarouselType } from "embla-carousel";
import { describe, expect, it, vi } from "vitest";
import { useEmblaAutoplayReset } from "./useEmblaAutoplayReset";

function createApi() {
  const reset = vi.fn();
  const listeners = new Map<string, () => void>();

  const api = {
    plugins: () => ({ autoplay: { reset } }),
    on: vi.fn((event: string, callback: () => void) => listeners.set(event, callback)),
    off: vi.fn((event: string) => listeners.delete(event)),
  } as unknown as EmblaCarouselType;

  return { api, reset, listeners };
}

function createApiWithoutAutoplay() {
  const listeners = new Map<string, () => void>();

  return {
    api: {
      plugins: () => ({}),
      on: (event: string, callback: () => void) => listeners.set(event, callback),
      off: (event: string) => listeners.delete(event),
    } as unknown as EmblaCarouselType,
    listeners,
  };
}

describe("useEmblaAutoplayReset", () => {
  it("does nothing without an Embla api", () => {
    expect(() => renderHook(() => useEmblaAutoplayReset(undefined))).not.toThrow();
  });

  it("tolerates a carousel without the autoplay plugin", () => {
    const { api, listeners } = createApiWithoutAutoplay();
    renderHook(() => useEmblaAutoplayReset(api));

    expect(() => listeners.get("select")?.()).not.toThrow();
  });

  it("rebinds when the api instance changes", () => {
    const first = createApi();
    const second = createApi();
    const { rerender } = renderHook(
      ({ api }: { api: EmblaCarouselType }) => useEmblaAutoplayReset(api),
      { initialProps: { api: first.api } },
    );

    rerender({ api: second.api });
    second.listeners.get("select")?.();

    expect(second.reset).toHaveBeenCalledOnce();
    expect(first.reset).not.toHaveBeenCalled();
  });

  it("resets autoplay when the selected snap or slides change", () => {
    const { api, reset, listeners } = createApi();
    const { unmount } = renderHook(() => useEmblaAutoplayReset(api));

    listeners.get("select")?.();
    listeners.get("reInit")?.();
    expect(reset).toHaveBeenCalledTimes(2);

    unmount();
    listeners.get("select")?.();
    listeners.get("reInit")?.();
    expect(reset).toHaveBeenCalledTimes(2);
  });
});
