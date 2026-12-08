import { data, type LoaderFunctionArgs, redirect } from "react-router";
import { CAREERS_IN_PAGE, DEFAULT_LANGUAGE } from "~/constants";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import parsePageParam from "~/utils/parsePageParam";
import { CareersHero, JobsSection } from "./components";

export { action } from "./actions/sendApplication";
export { default as ErrorBoundary } from "./components/CareersErrorBoundary";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    locale = (params.lang || DEFAULT_LANGUAGE) as Locale,
    page = parsePageParam(params.page);

  if (page === null) {
    return redirect(`/${locale}/careers`);
  }

  const [{ items: jobs, totalCount }, pageError] = await hooddb.getCareersPage(
    locale,
    page,
    CAREERS_IN_PAGE,
  );

  if (pageError) throw data({ message: "Internal Error" }, { status: 500 });

  const totalPages = Math.max(1, Math.ceil(totalCount / CAREERS_IN_PAGE));

  if (page > totalPages) {
    return redirect(`/${locale}/careers`);
  }

  return data({
    jobs: jobs as Job[],
    pagination: {
      currentPage: page,
      totalPages,
      totalCount,
    },
    metaTags: pageMetaTags(t, t("link.careers"), t("careers.description") || "Join our team"),
  });
};

export const meta = createMeta;

export default function Careers() {
  return (
    <div className="w-full relative min-h-[60vh]">
      <div className="px-4 py-8 md:py-12 rtl:text-right">
        <CareersHero />
        <JobsSection />
      </div>
    </div>
  );
}
