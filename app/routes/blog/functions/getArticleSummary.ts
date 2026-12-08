import type { ArticleDocument } from "~/types";
import parseArticleContent from "~/utils/parseArticleContent";

/**
 * Short plain-text summary from stored Tiptap JSON, or from an
 * already-parsed document (loaders parse once and reuse the result).
 */
export default function getArticleSummary(content: string | ArticleDocument | null) {
  try {
    const doc = typeof content === "string" ? parseArticleContent(content) : content;
    // Stryker disable next-line OptionalChaining: a null doc throws into the catch, which returns "" either way
    if (doc?.type !== "doc" || !Array.isArray(doc.content)) {
      return "";
    }

    const textParts: string[] = [];
    for (const node of doc.content) {
      if (node.type === "paragraph" && Array.isArray(node.content)) {
        const paragraphText = node.content.map((c) => (c.type === "text" ? c.text : "")).join("");
        if (paragraphText.trim()) {
          textParts.push(paragraphText.trim());
        }
      }
      if (textParts.length >= 3) break;
    }

    if (textParts.length === 0) {
      // Stryker disable ArrayDeclaration: the injected string has no text property, so it maps to ""
      return doc.content
        .flatMap((node) => node.content || [])
        .map((c) => (c.type === "text" ? c.text : ""))
        .join(" ")
        .slice(0, 200);
      // Stryker restore ArrayDeclaration
    }

    return textParts.join(" ");
  } catch {
    return "";
  }
}
