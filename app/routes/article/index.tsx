import { Icon } from "@iconify/react";
import { type RefObject, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { data, type LoaderFunctionArgs, useLoaderData } from "react-router";
import { ArticleContent, NavLink } from "~/components";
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
import { createMeta, pageMetaTags } from "~/utils/meta";
import { responsiveImageSources } from "~/utils/responsiveImage";
import { addViewedArticle, normalizeViewedArticles } from "~/utils/viewedArticles";
import getArticleSummary from "../blog/functions/getArticleSummary";
import ArticleHeader from "./components/ArticleHeader";
import loadParsedArticle from "./functions/loadParsedArticle";

const ARTICLE_IMAGE_WIDTHS = [400, 800, 1200];
const ARTICLE_IMAGE_SIZES = "(min-width: 1024px) 896px, 100vw";

const ARTICLE_VIEW_RATE_LIMIT = 30,
  RATE_LIMIT_WINDOW_MS = 60_000;

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang, slug } = params as { lang: Locale; slug: string };

  if (!lang || !slug) throw data({ message: "Not Found" }, { status: 404 });

  const { article, parsedContent, contentDocument } = await loadParsedArticle(
    (articleLang, articleSlug) => hooddb.getArticle(articleLang, articleSlug),
    lang,
    slug,
  );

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

  const [prevArticle] = await hooddb.getPrevArticle(lang, article.createdAt, article.id),
    [nextArticle] = await hooddb.getNextArticle(lang, article.createdAt, article.id),
    readingTime = calculateReadingTime(parsedContent),
    summary = getArticleSummary(parsedContent),
    author = article.authorDetails,
    authorName = author ? (lang === "ar" ? author.nameAr : (author.nameEn ?? author.nameAr)) : null,
    { content: _rawContent, authorDetails: _authorDetails, ...articleFields } = article;

  return data(
    {
      article: {
        ...articleFields,
        contentDocument,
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
    imageSources = article.image
      ? responsiveImageSources(article.image, ARTICLE_IMAGE_WIDTHS)
      : null,
    formatDate = (timestamp: number) => {
      return new Date(timestamp).toLocaleDateString(isAr ? "ar-QA" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    };

  return (
    <div className="bg-gray-50 min-h-screen">
      <ArticleHeader
        title={article.title}
        readingTime={article.readingTime}
        locale={locale}
        articleRef={articleContentRef as RefObject<HTMLElement>}
        createdAt={article.createdAt}
        views={article.views}
        authorName={article.authorName}
        formatDate={formatDate}
      />

      {article.image && (
        <div className="max-w-4xl mx-auto px-6 mt-8">
          <picture className="block">
            {imageSources && (
              <>
                <source
                  type="image/avif"
                  srcSet={imageSources.avifSrcSet}
                  sizes={ARTICLE_IMAGE_SIZES}
                />
                <source
                  type="image/webp"
                  srcSet={imageSources.webpSrcSet}
                  sizes={ARTICLE_IMAGE_SIZES}
                />
              </>
            )}
            <img
              src={article.image}
              width={1600}
              height={900}
              alt={article.title}
              className="w-full h-auto rounded-lg shadow-md"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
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
