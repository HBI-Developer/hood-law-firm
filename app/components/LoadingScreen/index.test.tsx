import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoadingScreen from "./index";

const overlayOf = (container: HTMLElement) =>
  container.querySelector("[data-loading-overlay]") as HTMLElement | null;

describe("LoadingScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fades out once and unmounts after the transition", () => {
    const { container, rerender } = render(<LoadingScreen open />);
    const overlay = overlayOf(container) as HTMLElement;

    expect(overlay.style.opacity).toBe("1");

    rerender(<LoadingScreen open={false} />);
    expect(overlay.style.opacity).toBe("0");
    expect(overlay.style.transition).toContain("300ms");

    act(() => vi.advanceTimersByTime(299));
    expect(container.contains(overlay)).toBe(true);

    act(() => vi.advanceTimersByTime(1));
    expect(container.contains(overlay)).toBe(false);
  });

  it("reopens on the same element when a click arrives mid fade-out", () => {
    const { container, rerender } = render(<LoadingScreen open />);
    const overlay = overlayOf(container) as HTMLElement;

    rerender(<LoadingScreen open={false} />);
    act(() => vi.advanceTimersByTime(100));
    rerender(<LoadingScreen open />);
    // Let the queued animation frame apply the target opacity.
    act(() => vi.advanceTimersByTime(20));

    expect(overlayOf(container)).toBe(overlay);
    expect(overlay.style.opacity).toBe("1");
    expect(overlay.style.animation).toBe("");
  });

  it("fades in again after a full hide", () => {
    const { container, rerender } = render(<LoadingScreen open />);

    rerender(<LoadingScreen open={false} />);
    act(() => vi.advanceTimersByTime(300));
    expect(overlayOf(container)).toBeNull();

    rerender(<LoadingScreen open />);
    const overlay = overlayOf(container) as HTMLElement;
    expect(overlay.style.opacity).toBe("0");

    act(() => vi.advanceTimersByTime(20));
    expect(overlay.style.opacity).toBe("1");
  });
});
