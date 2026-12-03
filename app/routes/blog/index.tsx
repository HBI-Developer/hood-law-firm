import { data, type LoaderFunctionArgs, redirect } from "react-router";
import { ARTICLES_IN_PAGE } from "~/constants";
import { hooddb } from "~/constants.server";
import { getFixedT, getLang } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import { ArticleList, BlogHeader, BlogPagination } from "./components";

export { default as ErrorBoundary } from "./components/BlogErrorBoundary";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    locale = await getLang(request, url),
    { page } = params,
    parsedPage = Number.parseInt(page || "1", 10);

  if (Number.isNaN(parsedPage) || parsedPage < 1) {
    return redirect(`/${locale}/blog`);
  }

  const [totalCount, countError] = await hooddb.getArticleCount(locale);

  if (countError) {
    throw data({ message: "Internal Error" }, { status: 500 });
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / ARTICLES_IN_PAGE));

  if (parsedPage > totalPages) {
    return redirect(`/${locale}/blog`);
  }

  const [paginatedArticles, articlesError] = await hooddb.getArticles(
    locale,
    ARTICLES_IN_PAGE,
    (parsedPage - 1) * ARTICLES_IN_PAGE,
  );

  if (articlesError) {
    throw data({ message: "Internal Error" }, { status: 500 });
  }

  const currentPage = parsedPage;

  return data({
    articles: paginatedArticles,
    totalPages,
    currentPage,
    metaTags: pageMetaTags(t, t("link.blog"), t("blog.description")),
  });
};

export const meta = createMeta;

export default function Blog() {
  return (
    <div className="bg-gray-50/50 min-h-screen">
      <div className="max-w-7xl mx-auto py-16 px-6">
        <BlogHeader />
        <ArticleList />
        <BlogPagination />
      </div>
    </div>
  );
}
