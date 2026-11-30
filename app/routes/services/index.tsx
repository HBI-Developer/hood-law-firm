import { data, type LoaderFunctionArgs } from "react-router";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import { ServicesHero, ServicesSection } from "./components";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang } = params as { lang: Locale },
    [servicesCollection, servicesError] = await hooddb.getServices(lang);

  return data({
    services: servicesCollection,
    servicesError,
    metaTags: pageMetaTags(t, t("link.services"), t("services.description")),
  });
};

export const meta = createMeta;

export default function Services() {
  return (
    <>
      <ServicesHero />
      <ServicesSection />
    </>
  );
}
