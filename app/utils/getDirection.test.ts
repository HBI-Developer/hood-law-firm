import { describe, expect, it } from "vitest";
import { getDirection, resolveDirection } from "./getDirection";

describe("getDirection", () => {
  it("detects every supported RTL script", () => {
    const scripts = [
      "مرحبا",
      "שלום",
      "ܐܒܐ",
      "ހި",
      "߀߁",
      "ࠀ",
      String.fromCodePoint(0x0840),
      String.fromCodePoint(0x1e900),
    ];

    for (const text of scripts) {
      expect(getDirection(text)).toBe("rtl");
    }
  });

  it("detects LTR letters from non-Arabic scripts", () => {
    expect(getDirection("Hello")).toBe("ltr");
    expect(getDirection("Привет")).toBe("ltr");
    expect(getDirection("Γειά")).toBe("ltr");
  });

  it("treats digits, punctuation, emoji, and empty strings as neutral", () => {
    expect(getDirection("12345")).toBe("neutral");
    expect(getDirection("!?")).toBe("neutral");
    expect(getDirection("👋")).toBe("neutral");
    expect(getDirection("")).toBe("neutral");
  });

  it("decides by the first strong character", () => {
    expect(getDirection("abc مرحبا")).toBe("ltr");
    expect(getDirection("مرحبا abc")).toBe("rtl");
    expect(getDirection("12 abc مرحبا")).toBe("ltr");
  });
});

describe("resolveDirection", () => {
  it("maps neutral content to LTR and keeps strong directions", () => {
    expect(resolveDirection("123")).toBe("ltr");
    expect(resolveDirection("Hello")).toBe("ltr");
    expect(resolveDirection("مرحبا")).toBe("rtl");
  });
});
