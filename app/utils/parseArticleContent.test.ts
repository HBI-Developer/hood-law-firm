import { describe, expect, it } from "vitest";
import parseArticleContent from "./parseArticleContent";

describe("parseArticleContent", () => {
  it("returns a valid document", () => {
    const doc = { type: "doc", content: [{ type: "paragraph", content: [] }] };

    expect(parseArticleContent(JSON.stringify(doc))).toEqual(doc);
  });

  it("returns null for malformed documents", () => {
    expect(parseArticleContent("not json")).toBeNull();
    expect(parseArticleContent("null")).toBeNull();
    expect(parseArticleContent(JSON.stringify({ type: "unknown", content: [] }))).toBeNull();
    expect(parseArticleContent(JSON.stringify({ type: "doc" }))).toBeNull();
    expect(parseArticleContent(JSON.stringify({ type: "doc", content: {} }))).toBeNull();
  });
});
