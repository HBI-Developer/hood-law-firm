import { describe, expect, it } from "vitest";
import loadingReducer, { isLoaded, isLoading } from "./loading";

describe("loading slice", () => {
  it("starts in the loading state", () => {
    expect(loadingReducer(undefined, { type: "unknown" })).toEqual({
      loading: true,
      generation: 0,
    });
  });

  it("sets the loading flag in both directions", () => {
    expect(isLoading().type).toBe("loading/isLoading");
    expect(isLoaded().type).toBe("loading/isLoaded");

    expect(loadingReducer({ loading: false, generation: 3 }, isLoading())).toEqual({
      loading: true,
      generation: 4,
    });
    expect(loadingReducer({ loading: true, generation: 3 }, isLoaded())).toEqual({
      loading: false,
      generation: 3,
    });
  });

  it("bumps the generation even when already loading", () => {
    expect(loadingReducer({ loading: true, generation: 5 }, isLoading())).toEqual({
      loading: true,
      generation: 6,
    });
  });
});
