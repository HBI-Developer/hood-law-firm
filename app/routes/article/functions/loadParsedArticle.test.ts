import { describe, expect, it, vi } from "vitest";
import loadParsedArticle from "./loadParsedArticle";

type Article = { content: string };

function fetcher(result: readonly [Article | undefined, boolean]) {
  return vi.fn((_lang: Locale, _slug: string) => Promise.resolve(result));
}

async function thrown(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error as { data: { message: string }; init: { status: number } };
  }
  throw new Error("expected loadParsedArticle to throw");
}

describe("loadParsedArticle", () => {
  it("throws the shared 500 when the fetch reports an error", async () => {
    const error = await thrown(loadParsedArticle(fetcher([undefined, true]), "en", "slug"));

    expect(error.init.status).toBe(500);
    expect(error.data).toEqual({ message: "Internal Error" });
  });

  it("throws the shared 404 when no article is found", async () => {
    const error = await thrown(loadParsedArticle(fetcher([undefined, false]), "ar", "missing"));

    expect(error.init.status).toBe(404);
    expect(error.data).toEqual({ message: "Not Found" });
  });

  it("returns the article with its parsed Tiptap document", async () => {
    const content = JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] });
    const article = { content };

    const result = await loadParsedArticle(fetcher([article, false]), "en", "slug");

    expect(result.article).toBe(article);
    expect(result.parsedContent).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
    expect(result.contentDocument).toBe(result.parsedContent);
  });

  it("falls back to the raw content when parsing fails", async () => {
    const article = { content: "not-json" };

    const result = await loadParsedArticle(fetcher([article, false]), "en", "slug");

    expect(result.parsedContent).toBeNull();
    expect(result.contentDocument).toBe("not-json");
  });
});
