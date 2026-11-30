import { data, type LoaderFunctionArgs, redirect } from "react-router";
import { CAREERS_IN_PAGE } from "~/constants";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import { CareersHero, JobsSection } from "./components";

export { action } from "./actions/sendApplication";
export { default as ErrorBoundary } from "./components/CareersErrorBoundary";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    locale = (params.lang || "en") as Locale;

  const page = Number.parseInt(params.page || "1", 10);
  if (Number.isNaN(page) || page < 1) {
    return redirect(`${url.origin}/${locale}/careers`);
  }

  const [totalCountResult, countError] = await hooddb.getCareersCount(locale);

  if (countError) throw data({ message: "Internal Error" }, { status: 500 });

  const totalCount = totalCountResult || 0,
    totalPages = Math.ceil(totalCount / CAREERS_IN_PAGE);

  if (totalPages > 0 && page > totalPages) {
    return redirect(`/${locale}/careers/${totalPages}`);
  }

  const [jobs, jobsError] = await hooddb.getCareers(
    locale,
    CAREERS_IN_PAGE,
    (page - 1) * CAREERS_IN_PAGE,
  );

  if (jobsError) throw data({ message: "Internal Error" }, { status: 500 });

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
