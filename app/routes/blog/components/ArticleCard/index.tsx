import { useSelector } from "react-redux";
import { NavLink } from "~/components";
import type { RootState } from "~/store";
import type { ArticleRecord } from "~/types";
import { responsiveImageSources } from "~/utils/responsiveImage";
import getArticleSummary from "../../functions/getArticleSummary";

const CARD_WIDTHS = [400, 800, 1200];
const CARD_SIZES = "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw";

interface Props {
  article: ArticleRecord;
}

export default function ArticleCard({ article }: Props) {
  const summary = getArticleSummary(article.content),
    locale = useSelector((state: RootState) => state.language.locale),
    sources = responsiveImageSources(article.image, CARD_WIDTHS);

  return (
    <NavLink
      to={`/${locale}/article/${article.slug}`}
      className="group flex flex-col bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300"
    >
      <div className="aspect-video relative overflow-hidden">
        <picture className="block w-full h-full">
          {sources && (
            <>
              <source type="image/avif" srcSet={sources.avifSrcSet} sizes={CARD_SIZES} />
              <source type="image/webp" srcSet={sources.webpSrcSet} sizes={CARD_SIZES} />
            </>
          )}
          <img
            src={article.image}
            width={1600}
            height={900}
            alt={article.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
            decoding="async"
          />
        </picture>
      </div>
      <div className="p-6 flex flex-col grow">
        <div className="text-gray-500 text-xs mb-2">
          {new Date(article.createdAt).toLocaleDateString(locale === "ar" ? "ar-QA" : "en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
        <h2 className="text-xl font-bold mb-3 text-secondary group-hover:text-side-1 transition-colors leading-tight grow">
          {article.title}
        </h2>
        <p className="text-gray-600 line-clamp-3 text-sm h-15 leading-5 text-justify">{summary}</p>
      </div>
    </NavLink>
  );
}
