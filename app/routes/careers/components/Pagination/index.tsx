import { Icon } from "@iconify/react";
import { NavLink, useLoaderData, useParams } from "react-router";
import type { loader } from "../../index";

export default function Pagination() {
  const { pagination } = useLoaderData<typeof loader>(),
    { lang } = useParams(),
    direction = lang === "ar" ? "rtl" : "ltr",
    createPageUrl = (pageNumber: number) => `/${lang}/careers/${pageNumber}`;

  if (pagination.totalPages <= 1) return null;

  return (
    <div className="flex justify-center items-center gap-2 mt-12 pb-8">
      {pagination.currentPage > 1 ? (
        <NavLink
          to={createPageUrl(pagination.currentPage - 1)}
          className="p-2 rounded-sm border border-secondary/10 hover:bg-secondary/5 transition-colors"
        >
          <Icon
            icon={direction === "rtl" ? "heroicons:chevron-right" : "heroicons:chevron-left"}
            className="w-6 h-6 text-secondary"
          />
        </NavLink>
      ) : (
        <button
          type="button"
          disabled
          className="p-2 rounded-sm border border-secondary/10 opacity-30 cursor-not-allowed"
        >
          <Icon
            icon={direction === "rtl" ? "heroicons:chevron-right" : "heroicons:chevron-left"}
            className="w-6 h-6 text-secondary"
          />
        </button>
      )}

      <div className="flex items-center gap-2">
        {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => {
          if (pagination.totalPages > 7) {
            if (
              p === 1 ||
              p === pagination.totalPages ||
              Math.abs(p - pagination.currentPage) <= 1
            ) {
              return (
                <NavLink
                  key={p}
                  to={createPageUrl(p)}
                  className={({ isActive }) =>
                    `w-10 h-10 rounded-sm font-bold transition-all flex items-center justify-center ${
                      isActive || (pagination.currentPage === 1 && p === 1)
                        ? "bg-secondary text-white"
                        : "hover:bg-secondary/5 text-secondary"
                    }`
                  }
                >
                  {p}
                </NavLink>
              );
            }
            if (p === 2 || p === pagination.totalPages - 1) {
              return (
                <span key={p} className="text-secondary/30">
                  ...
                </span>
              );
            }
            return null;
          }

          return (
            <NavLink
              key={p}
              to={createPageUrl(p)}
              className={({ isActive }) =>
                `w-10 h-10 rounded-sm font-bold transition-all flex items-center justify-center ${
                  isActive || (pagination.currentPage === 1 && p === 1)
                    ? "bg-secondary text-white"
                    : "hover:bg-secondary/5 text-secondary"
                }`
              }
            >
              {p}
            </NavLink>
          );
        })}
      </div>

      {pagination.currentPage < pagination.totalPages ? (
        <NavLink
          to={createPageUrl(pagination.currentPage + 1)}
          className="p-2 rounded-sm border border-secondary/10 hover:bg-secondary/5 transition-colors"
        >
          <Icon
            icon={direction === "rtl" ? "heroicons:chevron-left" : "heroicons:chevron-right"}
            className="w-6 h-6 text-secondary"
          />
        </NavLink>
      ) : (
        <button
          type="button"
          disabled
          className="p-2 rounded-sm border border-secondary/10 opacity-30 cursor-not-allowed"
        >
          <Icon
            icon={direction === "rtl" ? "heroicons:chevron-left" : "heroicons:chevron-right"}
            className="w-6 h-6 text-secondary"
          />
        </button>
      )}
    </div>
  );
}
