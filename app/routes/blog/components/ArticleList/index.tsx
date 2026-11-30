import { useTranslation } from "react-i18next";
import { useLoaderData, useNavigation } from "react-router";
import type { ArticleRecord } from "~/types";
import type { loader } from "../../index";
import ArticleCard from "../ArticleCard";
import SkeletonCard from "../SkeletonCard";

export default function ArticleList() {
  const { articles } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    navigation = useNavigation(),
    isLoading = navigation.state === "loading";

  return (
    <div className="relative">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-50/40 backdrop-blur-[2px] rounded-2xl transition-opacity duration-300">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-side-2 border-t-transparent rounded-full animate-spin mb-4"></div>
            <span className="text-secondary font-bold">{t("blog.loading")}...</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {isLoading && articles.length === 0
          ? // biome-ignore lint/suspicious/noArrayIndexKey: fixed number of skeleton placeholders
            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          : articles.map((article: ArticleRecord) => (
              <ArticleCard key={article.id} article={article} />
            ))}
      </div>

      {!isLoading && articles.length === 0 && (
        <div className="text-center py-24 bg-white rounded-2xl shadow-sm border border-gray-100">
          <div className="text-6xl mb-6">📋</div>
          <h3 className="text-2xl font-bold text-secondary">{t("blog.noArticle")}</h3>
          <p className="text-gray-500 mt-2">{t("blog.noArticleMessage")}</p>
        </div>
      )}
    </div>
  );
}
