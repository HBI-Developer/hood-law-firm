import { describe, expect, it } from "vitest";
import { initialVideoStage, nextVideoStage } from "./videoFallback";

describe("initialVideoStage", () => {
  it("plays the primary source when the browser can decode it", () => {
    expect(initialVideoStage(true, true)).toBe("primary");
    expect(initialVideoStage(true, false)).toBe("primary");
  });

  it("goes straight to the embed when decoding is unsupported and an embed exists", () => {
    expect(initialVideoStage(false, true)).toBe("embed");
  });

  it("still tries the primary source when there is no embed to fall back to", () => {
    expect(initialVideoStage(false, false)).toBe("primary");
  });
});

describe("nextVideoStage", () => {
  it("advances primary -> fallback -> embed", () => {
    expect(nextVideoStage("primary", true, true)).toBe("fallback");
    expect(nextVideoStage("fallback", true, true)).toBe("embed");
  });

  it("skips the fallback stage when no fallback source exists", () => {
    expect(nextVideoStage("primary", false, true)).toBe("embed");
  });

  it("returns null when no further source is available", () => {
    expect(nextVideoStage("primary", false, false)).toBeNull();
    expect(nextVideoStage("fallback", true, false)).toBeNull();
    expect(nextVideoStage("embed", true, true)).toBeNull();
  });
});
