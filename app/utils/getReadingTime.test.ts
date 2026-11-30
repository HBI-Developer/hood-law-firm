import { describe, expect, it } from "vitest";
import getReadingTime from "./getReadingTime";

describe("getReadingTime", () => {
  it("uses Arabic dual and plural forms at the right boundaries", () => {
    expect(getReadingTime(1, "ar")).toBe("دقيقة واحدة للقراءة");
    expect(getReadingTime(2, "ar")).toBe("دقيقتان للقراءة");
    expect(getReadingTime(3, "ar")).toBe("3 دقائق للقراءة");
    expect(getReadingTime(10, "ar")).toBe("10 دقائق للقراءة");
    expect(getReadingTime(11, "ar")).toBe("11 دقيقة للقراءة");
    expect(getReadingTime(100, "ar")).toBe("100 دقيقة للقراءة");
  });

  it("uses the singular English form only for one minute", () => {
    expect(getReadingTime(1, "en")).toBe("One Minute to Read");
    expect(getReadingTime(2, "en")).toBe("2 Minutes to Read");
    expect(getReadingTime(0, "en")).toBe("0 Minutes to Read");
  });

  it("returns the Arabic else form for zero minutes", () => {
    expect(getReadingTime(0, "ar")).toBe("0 دقيقة للقراءة");
  });
});
