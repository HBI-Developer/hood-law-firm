import { describe, expect, it } from "vitest";
import parsePageParam from "./parsePageParam";

describe("parsePageParam", () => {
  it("defaults a missing page to 1", () => {
    expect(parsePageParam(undefined)).toBe(1);
  });

  it("accepts plain positive integers", () => {
    expect(parsePageParam("1")).toBe(1);
    expect(parsePageParam("42")).toBe(42);
    expect(parsePageParam("01")).toBe(1);
  });

  it("rejects partial, signed, fractional and unsafe values", () => {
    expect(parsePageParam("")).toBeNull();
    expect(parsePageParam("0")).toBeNull();
    expect(parsePageParam("-1")).toBeNull();
    expect(parsePageParam("1abc")).toBeNull();
    expect(parsePageParam("1.5")).toBeNull();
    expect(parsePageParam(" 1")).toBeNull();
    expect(parsePageParam("1 ")).toBeNull();
    expect(parsePageParam("42\t")).toBeNull();
    expect(parsePageParam("9007199254740993")).toBeNull();
  });
});
