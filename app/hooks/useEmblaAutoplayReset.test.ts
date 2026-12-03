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

describe("useEmblaAutoplayReset", () => {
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
