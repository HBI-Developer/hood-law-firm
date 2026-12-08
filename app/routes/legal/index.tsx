import { type RefObject, useRef } from "react";
import { useSelector } from "react-redux";
import { data, type LoaderFunctionArgs, useLoaderData } from "react-router";
import { ArticleContent } from "~/components";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import type { RootState } from "~/store";
import calculateReadingTime from "~/utils/calculateReadingTime";
import { createMeta, pageMetaTags } from "~/utils/meta";
import ArticleHeader from "../article/components/ArticleHeader";
import loadParsedArticle from "../article/functions/loadParsedArticle";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang, slug } = params as { lang: Locale; slug: string },
    { article, parsedContent, contentDocument } = await loadParsedArticle(
      (articleLang, articleSlug) => hooddb.getLegal(articleLang, articleSlug),
      lang,
      slug,
    );

  const { content: _rawContent, ...articleFields } = article;

  return data({
    article: {
      ...articleFields,
      contentDocument,
    },
    readingTime: calculateReadingTime(parsedContent),
    direction: lang === "ar" ? ("rtl" as const) : ("ltr" as const),
    metaTags: pageMetaTags(t, ` | ${t("footer.terms")}`, t("about.description")),
  });
};

export const meta = createMeta;

export default function TermsAndConditions() {
  const { article, readingTime, direction } = useLoaderData<typeof loader>(),
    locale = useSelector((state: RootState) => state.language.locale),
    articleContentRef = useRef<HTMLElement>(null);

  return (
    <div className="bg-gray-50 min-h-screen">
      <ArticleHeader
        title={article.title}
        readingTime={readingTime}
        locale={locale}
        articleRef={articleContentRef as RefObject<HTMLElement>}
      />

      <div className="max-w-4xl mx-auto px-6 py-12">
        <article ref={articleContentRef} className="bg-white rounded-lg shadow-sm p-8 md:p-12">
          <ArticleContent content={article.contentDocument} direction={direction} />
        </article>
      </div>
    </div>
  );
}
