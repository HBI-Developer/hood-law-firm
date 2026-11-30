import { Icon } from "@iconify/react";
import { useTranslation } from "react-i18next";
import { NavLink, useParams } from "react-router";

export default function CtaSection() {
  const { t } = useTranslation(),
    { lang } = useParams();

  return (
    <section className="py-20 px-6 bg-secondary relative overflow-hidden">
      <div className="absolute top-0 left-0 w-64 h-64 bg-side-2/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-side-2/5 rounded-full translate-x-1/3 translate-y-1/3" />

      <div className="max-w-3xl mx-auto text-center relative z-10">
        <Icon icon="mdi:gavel" className="w-14 h-14 text-side-2 mx-auto mb-6" />
        <h2 className="text-3xl md:text-4xl font-bold font-primary text-white mb-6">
          {t("service.cta.title")}
        </h2>
        <p className="text-white/70 font-secondary text-lg leading-relaxed mb-10 max-w-2xl mx-auto">
          {t("service.cta.description")}
        </p>
        <NavLink
          to={`/${lang}/contact#contact`}
          className="inline-flex items-center gap-3 bg-side-2 text-secondary px-10 py-4 font-bold rounded-sm hover:bg-white transition-all duration-300 text-lg"
        >
          <Icon icon="mdi:phone-outline" className="w-5 h-5" />
          {t("service.cta.button")}
        </NavLink>
      </div>
    </section>
  );
}
