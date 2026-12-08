import { useTranslation } from "react-i18next";
import { isRouteErrorResponse, useRouteError } from "react-router";
import { NavLink } from "~/components";

export default function BlogErrorBoundary() {
  const error = useRouteError(),
    { t, i18n } = useTranslation(),
    locale = i18n.language as Locale,
    handleRetry = () => {
      window.location.reload();
    };

  let errorTitle = t("errors.error_fetching_data");

  if (isRouteErrorResponse(error)) {
    errorTitle = `${error.status} - ${error.statusText}`;
  }

  return (
    <div
      className="bg-gray-50/50 min-h-screen flex items-center justify-center p-6 text-center"
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-10 flex flex-col items-center">
          <div className="mb-6 inline-flex p-4 rounded-full bg-red-50 text-red-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-12 h-12"
            >
              <title>{t("errors.no_articles") || "No articles"}</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-4 font-primary">{errorTitle}</h1>

          <div className="flex justify-center gap-4 w-full">
            <NavLink
              to={`/${locale}`}
              className="px-6 py-3 rounded-xl border border-gray-200 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
            >
              {t("404.back_home") || "Back Home"}
            </NavLink>

            <button
              type="button"
              onClick={handleRetry}
              className="px-8 py-3 rounded-xl bg-side-2 text-secondary font-bold shadow-lg shadow-side-2/20 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
            >
              {t("errors.retry_fetch") || "Retry"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
