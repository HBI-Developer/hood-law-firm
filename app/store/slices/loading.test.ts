import { describe, expect, it } from "vitest";
import loadingReducer, { isLoaded, isLoading } from "./loading";

describe("loading slice", () => {
  it("starts in the loading state", () => {
    expect(loadingReducer(undefined, { type: "unknown" })).toEqual({ loading: true });
  });

  it("sets the loading flag in both directions", () => {
    expect(isLoading().type).toBe("loading/isLoading");
    expect(isLoaded().type).toBe("loading/isLoaded");

    expect(loadingReducer({ loading: false }, isLoading())).toEqual({ loading: true });
    expect(loadingReducer({ loading: true }, isLoaded())).toEqual({ loading: false });
  });
});
