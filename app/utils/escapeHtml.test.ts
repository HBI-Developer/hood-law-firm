import { describe, expect, it } from "vitest";
import escapeHtml from "./escapeHtml";

describe("escapeHtml", () => {
  it("escapes markup-significant characters", () => {
    expect(escapeHtml(`<a href="x" data-x='1'>Tom & Jerry</a>`)).toBe(
      "&lt;a href=&quot;x&quot; data-x=&#39;1&#39;&gt;Tom &amp; Jerry&lt;/a&gt;",
    );
  });

  it("leaves plain text unchanged", () => {
    expect(escapeHtml("طلب توظيف عادي 123")).toBe("طلب توظيف عادي 123");
  });
});
