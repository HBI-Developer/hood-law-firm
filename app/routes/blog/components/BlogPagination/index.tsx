import { useSelector } from "react-redux";
import { NavLink, useLoaderData, useParams } from "react-router";
import { DEFAULT_BLOG_CATEGORY } from "~/constants";
import type { RootState } from "~/store";
import getPaginationRange from "../../functions/getPaginationRange";
import type { loader } from "../../index";

export default function BlogPagination() {
  const { totalPages, currentPage } = useLoaderData<typeof loader>(),
    locale = useSelector((state: RootState) => state.language.locale),
    params = useParams();

  if (totalPages <= 1) return null;

  return (
    <div className="flex justify-center items-center gap-3 mt-16">
      {getPaginationRange(currentPage, totalPages).map((page, i) => {
        if (page === "...") {
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholders/pagination ranges
              key={`dots-${i}`}
              className="w-12 h-12 flex items-center justify-center text-gray-400 font-bold"
            >
              ...
            </span>
          );
        }

        return (
          <NavLink
            key={page}
            to={`/${locale}/blog/${params.category || DEFAULT_BLOG_CATEGORY}/${page}`}
            className={`w-12 h-12 flex items-center justify-center rounded-xl font-bold transition-all duration-300 ${
              currentPage === page
                ? "bg-side-2 text-secondary shadow-lg transform scale-110"
                : "bg-white text-gray-600 border border-gray-100 hover:border-side-2 hover:text-side-2"
            }`}
          >
            {page}
          </NavLink>
        );
      })}
    </div>
  );
}
