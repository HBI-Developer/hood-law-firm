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

  it("trims paragraph text before joining", () => {
    expect(getArticleSummary(asJson([paragraph("  padded  ")]))).toBe("padded");
  });

  it("does not read text from non-text paragraph children", () => {
    const doc = asJson([
      {
        type: "paragraph",
        content: [
          { type: "hardBreak", text: "LEAK" },
          { type: "text", text: "visible" },
        ],
      },
    ]);

    expect(getArticleSummary(doc)).toBe("visible");
  });

  it("does not read text from non-text children in the fallback", () => {
    const doc = asJson([
      {
        type: "bulletList",
        content: [
          { type: "hardBreak", text: "LEAK" },
          { type: "text", text: "visible" },
        ],
      },
    ]);

    expect(getArticleSummary(doc)).toBe(" visible");
  });

  it("treats a missing node content as empty in the fallback", () => {
    const doc = asJson([{ type: "paragraph" }]);

    expect(getArticleSummary(doc)).toBe("");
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

  it("returns an empty summary when a hostile document throws during traversal", () => {
    const hostile = {
      get type() {
        throw new Error("boom");
      },
      content: [],
    };

    expect(getArticleSummary(hostile as never)).toBe("");
  });

  it("rejects already-parsed documents that are not doc-shaped", () => {
    expect(
      getArticleSummary({ type: "unknown", content: [paragraph("hidden text")] } as never),
    ).toBe("");
    expect(getArticleSummary({ type: "doc", content: "hidden text" } as never)).toBe("");
    expect(getArticleSummary({ type: "doc", content: null } as never)).toBe("");
  });

  it("accepts an already-parsed document or null", () => {
    const doc = {
      type: "doc" as const,
      content: [{ type: "paragraph", content: [{ type: "text", text: "parsed text" }] }],
    };

    expect(getArticleSummary(doc)).toBe("parsed text");
    expect(getArticleSummary(null)).toBe("");
  });
});
