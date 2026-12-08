import type { ArticleDocument, ArticleNode } from "~/types";
import parseArticleContent from "./parseArticleContent";

const MAX_DEPTH = 50;

/**
 * Reading time from stored Tiptap JSON, or from an already-parsed document
 * (loaders parse once and reuse the result for the summary and rendering).
 */
export default function calculateReadingTime(content: string | ArticleDocument | null): number {
  try {
    const doc = typeof content === "string" ? parseArticleContent(content) : content;
    if (!doc || !Array.isArray(doc.content)) return 1;

    let wordCount = 0;

    const countWords = (nodes: ArticleNode[], depth = 0) => {
      if (depth > MAX_DEPTH) return;
      for (const node of nodes) {
        if (node.type === "text" && node.text?.trim()) {
          wordCount += node.text.trim().split(/\s+/).length;
        }
        if (node.content) {
          countWords(node.content, depth + 1);
        }
      }
    };

    countWords(doc.content);

    return Math.max(1, Math.ceil(wordCount / 200));
  } catch {
    return 1;
  }
}
