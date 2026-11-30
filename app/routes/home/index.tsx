import { data, type LoaderFunctionArgs } from "react-router";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta } from "~/utils/meta";
import {
  AwardsSection,
  HeroSection,
  MapSection,
  StatsSection,
  TestimonialsSection,
} from "./components";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang } = params as { lang: Locale },
    [stats, statsError] = await hooddb.getStats(lang),
    [awards, awardsError] = await hooddb.getAwards(),
    [testimonials, testimonialsError] = await hooddb.getTestimonials(lang);

  return data({
    stats,
    statsError,
    awards,
    awardsError,
    testimonials,
    testimonialsError,
    metaTags: {
      title: t("home"),
      description: t("description"),
    },
  });
};

export const meta = createMeta;

export default function Home() {
  return (
    <>
      <HeroSection />
      <StatsSection />
      <AwardsSection />
      <TestimonialsSection />
      <MapSection />
    </>
  );
}
