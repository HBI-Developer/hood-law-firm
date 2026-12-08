import { Icon } from "@iconify/react";
import { type RefObject, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { data, type LoaderFunctionArgs, useLoaderData } from "react-router";
import { ArticleContent, NavLink, ReadingProgressBar } from "~/components";
import { hooddb } from "~/constants.server";
import {
  legacyViewedArticlesCookie,
  viewedArticlesCookie,
  viewedArticlesTrackingEnabled,
} from "~/cookies.server";
import { dbWritable } from "~/databases/config.server";
import { getFixedT } from "~/i18n/server";
import { getClientIp, submissionRateLimiter } from "~/services/rateLimit.server";
import type { RootState } from "~/store";
import calculateReadingTime from "~/utils/calculateReadingTime";
import getReadingTime from "~/utils/getReadingTime";
import { createMeta, pageMetaTags } from "~/utils/meta";
import parseArticleContent from "~/utils/parseArticleContent";
import { addViewedArticle, normalizeViewedArticles } from "~/utils/viewedArticles";
import getArticleSummary from "../blog/functions/getArticleSummary";
import getViews from "./functions/getViews";

const ARTICLE_VIEW_RATE_LIMIT = 30,
  RATE_LIMIT_WINDOW_MS = 60_000;

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang, slug } = params as { lang: Locale; slug: string };

  if (!lang || !slug) throw data({ message: "Not Found" }, { status: 404 });

  const [article, error] = await hooddb.getArticle(lang, slug);

  if (error) {
    throw data({ message: "Internal Error" }, { status: 500 });
  }

  if (!article) {
    throw data({ message: "Not Found" }, { status: 404 });
  }

  const cookieHeader = request.headers.get("Cookie");
  let viewedArticles: string[] = [];

  if (viewedArticlesTrackingEnabled) {
    const signedViewed = await viewedArticlesCookie.parse(cookieHeader);
    viewedArticles = Array.isArray(signedViewed)
      ? normalizeViewedArticles(signedViewed)
      : normalizeViewedArticles(await legacyViewedArticlesCookie.parse(cookieHeader));
  }

  let updatedViews = article.views || 0,
    setCookieHeader: string | null = null;

  if (viewedArticlesTrackingEnabled && !viewedArticles.includes(article.slug)) {
    const rateLimit = submissionRateLimiter.consume(
      `article-view:${getClientIp(request)}`,
      ARTICLE_VIEW_RATE_LIMIT,
      RATE_LIMIT_WINDOW_MS,
    );

    if (dbWritable && rateLimit.allowed) {
      // Atomic increment: two concurrent first views must not overwrite each other.
      const [views, updateError] = await hooddb.incrementArticleViews(article.id);

      updatedViews = updateError || views === null ? (article.views ?? 0) : views;

      if (!updateError) {
        viewedArticles = addViewedArticle(viewedArticles, article.slug);
        setCookieHeader = await viewedArticlesCookie.serialize(viewedArticles);
      }
    }
  }

  const parsedContent = parseArticleContent(article.content),
    [prevArticle] = await hooddb.getPrevArticle(lang, article.createdAt, article.id),
    [nextArticle] = await hooddb.getNextArticle(lang, article.createdAt, article.id),
    readingTime = calculateReadingTime(parsedContent),
    summary = getArticleSummary(parsedContent),
    author = article.authorDetails,
    authorName = author ? (lang === "ar" ? author.nameAr : (author.nameEn ?? author.nameAr)) : null,
    { content: rawContent, authorDetails: _authorDetails, ...articleFields } = article;

  return data(
    {
      article: {
        ...articleFields,
        contentDocument: parsedContent ?? rawContent,
        views: updatedViews,
        readingTime,
        authorName,
      },
      prevArticle,
      nextArticle,
      direction: lang === "ar" ? ("rtl" as const) : ("ltr" as const),
      metaTags: pageMetaTags(
        t,
        article.title,
        `${summary.slice(0, 150)}${summary.length > 150 ? "..." : ""}`,
      ),
    },
    {
      headers: setCookieHeader ? { "Set-Cookie": setCookieHeader } : {},
    },
  );
};

export const meta = createMeta;

export default function Article() {
  const { article, prevArticle, nextArticle, direction } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    locale = useSelector((state: RootState) => state.language.locale),
    isAr = locale === "ar",
    articleContentRef = useRef<HTMLElement>(null),
    formatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString(isAr ? "ar-QA" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    };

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
              <Icon icon="lucide:calendar" className="w-4 h-4" />
              <span>{formatDate(article.createdAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon icon="lucide:clock" className="w-4 h-4" />
              <span>{getReadingTime(article.readingTime, locale)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Icon icon="lucide:eye" className="w-4 h-4" />
              <span>{getViews(article.views, locale)}</span>
            </div>
            {article.authorName && (
              <div className="flex items-center gap-2">
                <Icon icon="uix:blog-author" className="w-4 h-4" />
                <span>{article.authorName}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {article.image && (
        <div className="max-w-4xl mx-auto px-6 mt-8">
          <img
            src={article.image}
            width={1600}
            height={900}
            alt={article.title}
            className="w-full h-auto rounded-lg shadow-md"
            loading="lazy"
            decoding="async"
          />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 py-12">
        <article ref={articleContentRef} className="bg-white rounded-lg shadow-sm p-8 md:p-12">
          <ArticleContent content={article.contentDocument} direction={direction} />

          <div className="mt-12 pt-6 border-t border-gray-200 text-gray-500 text-sm italic">
            {t("article.last_modified")}: {formatDate(article.modifiedAt)}
          </div>
        </article>

        {(prevArticle || nextArticle) && (
          <div className="mt-12 flex flex-col gap-6">
            {prevArticle ? (
              <NavLink to={`/${locale}/article/${prevArticle.slug}`} className="group block">
                <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 hover:border-secondary transition-all duration-300">
                  <div className="flex items-center gap-2 text-gray-500 text-sm mb-2">
                    {isAr ? (
                      <Icon icon="lucide:chevron-right" className="w-4 h-4" />
                    ) : (
                      <Icon icon="lucide:chevron-left" className="w-4 h-4" />
                    )}
                    <span className="font-semibold">{t("article.prev_article")}</span>
                  </div>
                  <h3 className="text-secondary font-bold group-hover:text-side-2 transition-colors line-clamp-2">
                    {prevArticle.title}
                  </h3>
                </div>
              </NavLink>
            ) : (
              <div />
            )}

            {nextArticle && (
              <NavLink to={`/${locale}/article/${nextArticle.slug}`} className="group block">
                <div
                  className={`bg-white rounded-lg shadow-sm p-6 border border-gray-200 hover:border-secondary transition-all duration-300 ${isAr ? "text-left" : "text-right"}`}
                >
                  <div
                    className={`flex items-center gap-2 text-gray-500 text-sm mb-2 ${isAr ? "flex-row-reverse" : "justify-end"}`}
                  >
                    {isAr ? (
                      <Icon icon="lucide:chevron-left" className="w-4 h-4" />
                    ) : (
                      <Icon icon="lucide:chevron-right" className="w-4 h-4" />
                    )}
                    <span className="font-semibold">{t("article.next_article")}</span>
                  </div>
                  <h3 className="text-secondary font-bold group-hover:text-side-2 transition-colors line-clamp-2">
                    {nextArticle.title}
                  </h3>
                </div>
              </NavLink>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
