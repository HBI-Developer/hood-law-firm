import { data, type LoaderFunctionArgs, redirect } from "react-router";
import { ARTICLES_IN_PAGE, DEFAULT_BLOG_CATEGORY } from "~/constants";
import { hooddb } from "~/constants.server";
import { getFixedT, getLang } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import { ArticleList, BlogHeader, BlogPagination, CategoryFilter } from "./components";

export { default as ErrorBoundary } from "./components/BlogErrorBoundary";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    locale = await getLang(request, url),
    { category, page } = params,
    selectedCategoryId = category || DEFAULT_BLOG_CATEGORY,
    parsedPage = Number.parseInt(page || "1", 10),
    categoryId = Number.parseInt(selectedCategoryId, 10);

  if (Number.isNaN(parsedPage) || parsedPage < 1 || Number.isNaN(categoryId)) {
    return redirect(`/${locale}/blog`);
  }

  const [categories, categoriesError] = await hooddb.getArticleCategories(locale),
    [totalCount, countError] = await hooddb.getArticleCount(locale, categoryId),
    [paginatedArticles, articlesError] = await hooddb.getArticles(
      locale,
      categoryId,
      ARTICLES_IN_PAGE,
      (parsedPage - 1) * ARTICLES_IN_PAGE,
    );

  if (categoriesError || countError || articlesError) {
    throw data({ message: "Internal Error" }, { status: 500 });
  }

  const currentPage = parsedPage,
    totalPages = Math.ceil(totalCount / ARTICLES_IN_PAGE);

  return data({
    articles: paginatedArticles,
    categories,
    totalPages,
    currentPage,
    selectedCategoryId: categoryId,
    metaTags: pageMetaTags(t, t("link.blog"), t("blog.description")),
  });
};

export const meta = createMeta;

export default function Blog() {
  return (
    <div className="bg-gray-50/50 min-h-screen">
      <div className="max-w-7xl mx-auto py-16 px-6">
        <BlogHeader />
        <CategoryFilter />
        <ArticleList />
        <BlogPagination />
      </div>
    </div>
  );
}
