import type { ArticleNode } from "~/types";

export default function calculateReadingTime(contentJson: string): number {
  try {
    const doc = JSON.parse(contentJson) as { content?: ArticleNode[] };
    let wordCount = 0;

    const countWords = (nodes: ArticleNode[]) => {
      for (const node of nodes) {
        if (node.type === "text" && node.text?.trim()) {
          wordCount += node.text.trim().split(/\s+/).length;
        }
        if (node.content) {
          countWords(node.content);
        }
      }
    };

    // Stryker disable next-line ConditionalExpression: a missing content array throws and is caught below
    if (doc.content) {
      countWords(doc.content);
    }

    return Math.max(1, Math.ceil(wordCount / 200));
  } catch {
    return 1;
  }
}
