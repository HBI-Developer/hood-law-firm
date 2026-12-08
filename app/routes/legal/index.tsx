import { Icon } from "@iconify/react";
import { type RefObject, useRef } from "react";
import { useSelector } from "react-redux";
import { data, type LoaderFunctionArgs, useLoaderData } from "react-router";
import { ArticleContent, ReadingProgressBar } from "~/components";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import type { RootState } from "~/store";
import calculateReadingTime from "~/utils/calculateReadingTime";
import getReadingTime from "~/utils/getReadingTime";
import { createMeta, pageMetaTags } from "~/utils/meta";
import parseArticleContent from "~/utils/parseArticleContent";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang, slug } = params as { lang: Locale; slug: string },
    [article, error] = await hooddb.getLegal(lang, slug);

  if (error) {
    throw data({ message: "Internal Error" }, { status: 500 });
  }

  if (!article) {
    throw data({ message: "Not Found" }, { status: 404 });
  }

  const parsedContent = parseArticleContent(article.content),
    { content: rawContent, ...articleFields } = article;

  return data({
    article: {
      ...articleFields,
      contentDocument: parsedContent ?? rawContent,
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
      <ReadingProgressBar articleRef={articleContentRef as RefObject<HTMLElement>} />

      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <h1 className="text-3xl md:text-4xl font-bold text-secondary mb-6 leading-tight">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-gray-600 text-sm border-t border-gray-200 pt-6">
            <div className="flex items-center gap-2">
              <Icon icon="lucide:clock" className="w-4 h-4" />
              <span>{getReadingTime(readingTime, locale)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <article ref={articleContentRef} className="bg-white rounded-lg shadow-sm p-8 md:p-12">
          <ArticleContent content={article.contentDocument} direction={direction} />
        </article>
      </div>
    </div>
  );
}
