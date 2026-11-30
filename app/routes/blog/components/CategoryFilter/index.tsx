import { useRef } from "react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { useLoaderData, useParams } from "react-router";
import { NavLink } from "~/components";
import { DEFAULT_BLOG_CATEGORY } from "~/constants";
import type { RootState } from "~/store";
import type { loader } from "../../index";

export default function CategoryFilter() {
  const { categories, selectedCategoryId } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    locale = useSelector((state: RootState) => state.language.locale),
    params = useParams(),
    categoryIsAdded = useRef(false);

  return (
    <div className="flex flex-wrap justify-center gap-4 mb-12">
      {categories.map((cat) => {
        if (!params.category && String(cat.id) === DEFAULT_BLOG_CATEGORY) {
          return (
            <Button
              key={cat.id}
              onClick={() => {
                if (categoryIsAdded.current) return;
                const newUrl = `${window.location.pathname}/${cat.id}`;
                window.history.replaceState({ path: newUrl }, "", newUrl);
                categoryIsAdded.current = true;
              }}
              className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-300 border-2 ${
                selectedCategoryId === cat.id
                  ? "bg-secondary text-primary border-secondary shadow-md"
                  : "bg-white text-gray-600 border-gray-100 hover:border-side-2"
              }`}
            >
              {t(`blog.category.${cat.category}`)}
            </Button>
          );
        }

        return (
          <NavLink
            key={cat.id}
            to={`/${locale}/blog/${cat.id}`}
            className={`px-8 py-2.5 rounded-full text-sm font-bold transition-all duration-300 border-2 ${
              selectedCategoryId === cat.id
                ? "bg-secondary text-primary border-secondary shadow-md"
                : "bg-white text-gray-600 border-gray-100 hover:border-side-2"
            }`}
          >
            {t(`blog.category.${cat.category}`)}
          </NavLink>
        );
      })}
    </div>
  );
}
