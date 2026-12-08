import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSubmitGuard } from "./useSubmitGuard";

type State = "idle" | "submitting" | "loading";

describe("useSubmitGuard", () => {
  it("blocks a second claim until the fetcher settles", () => {
    const { result, rerender } = renderHook(
      ({ state }: { state: State }) => useSubmitGuard(state),
      {
        initialProps: { state: "idle" as State },
      },
    );

    expect(result.current.isSending).toBe(false);
    act(() => {
      expect(result.current.begin()).toBe(true);
      expect(result.current.begin()).toBe(false);
    });
    expect(result.current.isSending).toBe(true);

    rerender({ state: "submitting" });
    act(() => {
      expect(result.current.begin()).toBe(false);
    });

    rerender({ state: "idle" });
    expect(result.current.isSending).toBe(false);
    act(() => {
      expect(result.current.begin()).toBe(true);
    });
  });

  it("releases the latch when the submission is cancelled", () => {
    const { result } = renderHook(() => useSubmitGuard("idle"));

    expect(result.current.isSending).toBe(false);
    act(() => {
      expect(result.current.begin()).toBe(true);
    });
    act(() => {
      result.current.cancel();
    });

    expect(result.current.isSending).toBe(false);
    act(() => {
      expect(result.current.begin()).toBe(true);
    });
  });
});
