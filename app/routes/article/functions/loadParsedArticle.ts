import { data } from "react-router";
import parseArticleContent from "~/utils/parseArticleContent";

type FetchArticle<T> = (lang: Locale, slug: string) => Promise<readonly [T | undefined, boolean]>;

/** Fetch an article-like row or throw the shared 500/404 route errors. */
export default async function loadParsedArticle<T extends { content: string }>(
  fetchArticle: FetchArticle<T>,
  lang: Locale,
  slug: string,
) {
  const [article, error] = await fetchArticle(lang, slug);

  if (error) {
    throw data({ message: "Internal Error" }, { status: 500 });
  }

  if (!article) {
    throw data({ message: "Not Found" }, { status: 404 });
  }

  const parsedContent = parseArticleContent(article.content);

  return { article, parsedContent, contentDocument: parsedContent ?? article.content };
}
