import { describe, expect, it } from "vitest";
import { formatVideoTime } from "./time";

describe("formatVideoTime", () => {
  it("formats seconds and minutes as m:ss", () => {
    expect(formatVideoTime(0)).toBe("0:00");
    expect(formatVideoTime(5)).toBe("0:05");
    expect(formatVideoTime(65)).toBe("1:05");
    expect(formatVideoTime(98)).toBe("1:38");
  });

  it("formats an hour or more as h:mm:ss", () => {
    expect(formatVideoTime(3600)).toBe("1:00:00");
    expect(formatVideoTime(3661)).toBe("1:01:01");
    expect(formatVideoTime(7325)).toBe("2:02:05");
  });

  it("truncates fractional seconds", () => {
    expect(formatVideoTime(65.9)).toBe("1:05");
  });

  it("clamps negative and non-finite input to 0:00", () => {
    expect(formatVideoTime(-10)).toBe("0:00");
    expect(formatVideoTime(Number.NaN)).toBe("0:00");
    expect(formatVideoTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});
