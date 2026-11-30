import type { ArticleDocument } from "~/types";

export default function getArticleSummary(contentJson: string) {
  try {
    const doc = JSON.parse(contentJson) as ArticleDocument;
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
      return doc.content
        .flatMap((node) => node.content || [])
        .map((c) => (c.type === "text" ? c.text : ""))
        .join(" ")
        .slice(0, 200);
    }

    return textParts.join(" ");
  } catch {
    return "";
  }
}
