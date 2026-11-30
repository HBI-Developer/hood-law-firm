import { useTranslation } from "react-i18next";
import { data, type LoaderFunctionArgs, useLoaderData, useParams } from "react-router";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta } from "~/utils/meta";
import {
  ApproachSection,
  CtaSection,
  ErrorView,
  FaqSection,
  FeaturesSection,
  NotFoundView,
  OverviewSection,
  ServiceHero,
  WhyChooseUsSection,
} from "./components";

type Features = Array<{ icon: string; title: string; description: string }>;
type ProcessSteps = Array<{
  number: number;
  title: string;
  description: string;
}>;
type WhyChooseUs = Array<{ icon: string; title: string; description: string }>;
type FAQs = Array<{ question: string; answer: string }>;

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang, slug } = params as { lang: Locale; slug: string },
    [service, serviceError] = await hooddb.getService(lang || "en", slug),
    features: Features = JSON.parse(service?.features || "[]"),
    processSteps: ProcessSteps = JSON.parse(service?.process || "[]"),
    whyChooseUs: WhyChooseUs = JSON.parse(service?.reasons || "[]"),
    faqs: FAQs = JSON.parse(service?.faq || "[]");

  return data({
    service,
    serviceError,
    features,
    processSteps,
    whyChooseUs,
    faqs,
    metaTags: {
      title: t("title", { title: service?.label || "service" }),
      description: service?.overview || t("about.description"),
    },
  });
};

export const meta = createMeta;

export default function Service() {
  const { service, serviceError } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    { lang } = useParams(),
    handleRetry = () => {
      window.location.reload();
    };

  if (serviceError) {
    return <ErrorView onRetry={handleRetry} t={t} />;
  }

  if (!service) {
    return <NotFoundView lang={lang || "en"} t={t} />;
  }

  return (
    <div className="bg-stone-50">
      <ServiceHero />
      <OverviewSection />
      <FeaturesSection />
      <ApproachSection />
      <WhyChooseUsSection />
      <FaqSection />
      <CtaSection />
    </div>
  );
}
