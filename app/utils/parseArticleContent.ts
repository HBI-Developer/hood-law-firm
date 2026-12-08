import type { ArticleDocument } from "~/types";

/** Parse stored Tiptap JSON once, returning null for any malformed document. */
export default function parseArticleContent(contentJson: string): ArticleDocument | null {
  try {
    const doc = JSON.parse(contentJson) as ArticleDocument | null;
    // Stryker disable next-line OptionalChaining: a null doc throws into the catch, which returns null either way
    return doc?.type === "doc" && Array.isArray(doc.content) ? doc : null;
  } catch {
    return null;
  }
}
