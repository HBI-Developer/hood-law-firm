import { describe, expect, it } from "vitest";
import loadingReducer, {
  clearPendingNavigation,
  isLoaded,
  isLoading,
  markPendingNavigation,
} from "./loading";

describe("loading slice", () => {
  it("starts in the loading state", () => {
    expect(loadingReducer(undefined, { type: "unknown" })).toEqual({
      loading: true,
      generation: 0,
      pendingNavigation: false,
    });
  });

  it("sets the loading flag in both directions", () => {
    expect(isLoading().type).toBe("loading/isLoading");
    expect(isLoaded().type).toBe("loading/isLoaded");

    expect(
      loadingReducer({ loading: false, generation: 3, pendingNavigation: false }, isLoading()),
    ).toEqual({
      loading: true,
      generation: 4,
      pendingNavigation: false,
    });
    expect(
      loadingReducer({ loading: true, generation: 3, pendingNavigation: false }, isLoaded()),
    ).toEqual({
      loading: false,
      generation: 3,
      pendingNavigation: false,
    });
  });

  it("bumps the generation even when already loading", () => {
    expect(
      loadingReducer({ loading: true, generation: 5, pendingNavigation: false }, isLoading()),
    ).toEqual({
      loading: true,
      generation: 6,
      pendingNavigation: false,
    });
  });

  it("marks a click-pending navigation and bumps the generation", () => {
    expect(markPendingNavigation().type).toBe("loading/markPendingNavigation");

    expect(
      loadingReducer(
        { loading: false, generation: 2, pendingNavigation: false },
        markPendingNavigation(),
      ),
    ).toEqual({
      loading: true,
      generation: 3,
      pendingNavigation: true,
    });
  });

  it("clears the pending flag on router-confirmed load and on settle", () => {
    const pending = { loading: true, generation: 3, pendingNavigation: true };

    expect(loadingReducer(pending, isLoading())).toEqual({
      loading: true,
      generation: 4,
      pendingNavigation: false,
    });
    expect(loadingReducer(pending, isLoaded())).toEqual({
      loading: false,
      generation: 3,
      pendingNavigation: false,
    });
    expect(loadingReducer(pending, clearPendingNavigation())).toEqual({
      loading: true,
      generation: 3,
      pendingNavigation: false,
    });
  });
});
