import { data, type LoaderFunctionArgs } from "react-router";
import { RecaptchaManager } from "~/components";
import { hooddb } from "~/constants.server";
import { getFixedT } from "~/i18n/server";
import { createMeta, pageMetaTags } from "~/utils/meta";
import { ConsultationForm, ContactHero } from "./components";

export { action } from "./actions/sendEmail";
export { default as ErrorBoundary } from "./components/ContactErrorBoundary";

export const loader = async ({ request, params, url }: LoaderFunctionArgs) => {
  const t = await getFixedT(request, url),
    { lang } = params as { lang: Locale },
    [services, servicesError] = await hooddb.getServices(lang);

  return data({
    services,
    servicesError,
    metaTags: pageMetaTags(t, t("link.contact"), t("contact.description")),
  });
};

export const meta = createMeta;

export default function Contact() {
  return (
    <RecaptchaManager>
      <ContactHero />
      <ConsultationForm />
    </RecaptchaManager>
  );
}
