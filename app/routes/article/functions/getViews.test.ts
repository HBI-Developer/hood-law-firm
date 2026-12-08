import { describe, expect, it } from "vitest";
import getViews from "./getViews";

describe("getViews (Arabic plural rules)", () => {
  it.each([
    [0, "ﻻ مشاهدات"],
    [1, "مشاهدة واحدة"],
    [2, "مشاهدتان"],
    [3, "3 مشاهدات"],
    [10, "10 مشاهدات"],
    [11, "11 مشاهدة"],
    [100, "100 مشاهدة"],
    [-1, "-1 مشاهدة"],
  ])("ar: %i views -> %s", (views, expected) => {
    expect(getViews(views, "ar")).toBe(expected);
  });
});

describe("getViews (English)", () => {
  it.each([
    [0, "No Views"],
    [1, "1 View"],
    [2, "2 Views"],
    [999, "999 Views"],
    [-5, "-5 Views"],
  ])("en: %i views -> %s", (views, expected) => {
    expect(getViews(views, "en")).toBe(expected);
  });
});
