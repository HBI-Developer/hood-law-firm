import { describe, expect, it } from "vitest";
import { addViewedArticle, MAX_VIEWED_ARTICLES, normalizeViewedArticles } from "./viewedArticles";

describe("normalizeViewedArticles", () => {
  it("accepts a string array", () => {
    expect(normalizeViewedArticles(["first", "second"])).toEqual(["first", "second"]);
  });

  it("rejects non-array and mixed payloads", () => {
    expect(normalizeViewedArticles(null)).toEqual([]);
    expect(normalizeViewedArticles({})).toEqual([]);
    expect(normalizeViewedArticles(5)).toEqual([]);
    expect(normalizeViewedArticles("slug")).toEqual([]);
    expect(normalizeViewedArticles(["valid", 5])).toEqual([]);
  });

  it("keeps only the newest entries when the list is oversized", () => {
    const slugs = Array.from({ length: MAX_VIEWED_ARTICLES + 5 }, (_, i) => `slug-${i}`);

    expect(normalizeViewedArticles(slugs)).toEqual(slugs.slice(-MAX_VIEWED_ARTICLES));
  });
});

describe("addViewedArticle", () => {
  it("appends a slug once and caps the list", () => {
    expect(addViewedArticle(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(addViewedArticle(["a", "b"], "a")).toEqual(["b", "a"]);

    const full = Array.from({ length: MAX_VIEWED_ARTICLES }, (_, i) => `slug-${i}`);
    expect(addViewedArticle(full, "newest")).toEqual([...full.slice(1), "newest"]);
  });
});
