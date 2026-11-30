import { describe, expect, it } from "vitest";
import getPaginationRange from "./getPaginationRange";

describe("getPaginationRange", () => {
  it("handles zero, one, and two pages", () => {
    expect(getPaginationRange(1, 0)).toEqual([]);
    expect(getPaginationRange(1, 1)).toEqual([1]);
    expect(getPaginationRange(1, 2)).toEqual([1, 2]);
  });

  it("shows the current page with its neighbours and both edges", () => {
    expect(getPaginationRange(5, 10)).toEqual([1, "...", 4, 5, 6, "...", 10]);
    expect(getPaginationRange(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("never emits a leading ellipsis", () => {
    expect(getPaginationRange(1, 10)).toEqual([1, 2, "...", 10]);
    expect(getPaginationRange(2, 10)).toEqual([1, 2, 3, "...", 10]);
  });

  it("keeps the last page reachable from the end", () => {
    expect(getPaginationRange(10, 10)).toEqual([1, "...", 9, 10]);
    expect(getPaginationRange(9, 10)).toEqual([1, "...", 8, 9, 10]);
  });
});
