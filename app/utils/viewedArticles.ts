import { z } from "zod";

export const MAX_VIEWED_ARTICLES = 50;

const viewedArticlesSchema = z.array(z.string());

/**
 * Validate an untrusted cookie payload as a list of viewed article slugs.
 * Anything that is not a string array becomes an empty list. The result is
 * capped so the serialized cookie can never outgrow the browser limit.
 */
export function normalizeViewedArticles(value: unknown): string[] {
  const parsed = viewedArticlesSchema.safeParse(value);
  return parsed.success ? parsed.data.slice(-MAX_VIEWED_ARTICLES) : [];
}

/** Return a new capped list with the slug appended once. */
export function addViewedArticle(viewed: string[], slug: string): string[] {
  return [...viewed.filter((entry) => entry !== slug), slug].slice(-MAX_VIEWED_ARTICLES);
}
