import { describe, expect, it } from "vitest";
import getArticleSummary from "./getArticleSummary";

function asJson(content: unknown[]) {
  return asJsonWithType("doc", content);
}

function asJsonWithType(type: string, content: unknown[]) {
  return JSON.stringify({ type, content });
}

function paragraph(text: string) {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

describe("getArticleSummary", () => {
  it("extracts paragraph text from a TipTap document", () => {
    const doc = JSON.stringify({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "First paragraph." }] },
        { type: "paragraph", content: [{ type: "text", text: "Second paragraph." }] },
      ],
    });

    expect(getArticleSummary(doc)).toBe("First paragraph. Second paragraph.");
  });

  it("stops after three paragraphs", () => {
    const doc = asJson([paragraph("one"), paragraph("two"), paragraph("three"), paragraph("four")]);

    expect(getArticleSummary(doc)).toBe("one two three");
  });

  it("skips blank paragraphs and non-text nodes", () => {
    const doc = asJson([
      { type: "paragraph", content: [{ type: "text", text: "   " }] },
      { type: "paragraph", content: [{ type: "hardBreak" }, { type: "text", text: "real text" }] },
    ]);

    expect(getArticleSummary(doc)).toBe("real text");
  });

  it("falls back to flattened text for documents without paragraphs", () => {
    const doc = asJson([
      {
        type: "bulletList",
        content: [
          { type: "text", text: "Hello" },
          { type: "text", text: "world" },
        ],
      },
    ]);

    expect(getArticleSummary(doc)).toBe("Hello world");
  });

  it("caps the fallback at 200 characters", () => {
    const text = "x".repeat(250);
    const doc = asJson([{ type: "heading", content: [{ type: "text", text }] }]);

    expect(getArticleSummary(doc)).toBe("x".repeat(200));
  });

  it("never leaks raw JSON into a meta description", () => {
    expect(getArticleSummary("not json")).toBe("");
    expect(getArticleSummary(JSON.stringify({ type: "unknown" }))).toBe("");
    expect(getArticleSummary(asJsonWithType("unknown", [paragraph("hidden text")]))).toBe("");
    expect(getArticleSummary(JSON.stringify({ type: "doc" }))).toBe("");
    expect(getArticleSummary(JSON.stringify({ type: "doc", content: {} }))).toBe("");
  });
});
