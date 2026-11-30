import { Icon } from "@iconify/react";
import { useTranslation } from "react-i18next";
import { NavLink, useLoaderData, useParams } from "react-router";
import type { loader } from "../../index";

export default function ServiceHero() {
  const { service } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    { lang } = useParams();

  return (
    <section className="relative h-[60vh] min-h-100 w-full flex items-end overflow-hidden">
      <div className="absolute inset-0 z-0">
        <div className="w-full h-full animate-slow-zoom">
          <img
            src={service?.image}
            alt={service?.label}
            className="w-full h-full object-cover"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="absolute inset-0 bg-linear-to-t from-secondary via-secondary/70 to-secondary/30" />
      </div>

      <div className="relative z-10 container mx-auto px-6 pb-16">
        <nav
          aria-label={t("service.breadcrumb")}
          className="flex items-center gap-2 text-white/60 text-sm font-secondary mb-6 opacity-0 animate-fade-in-up"
        >
          <NavLink to={`/${lang}`} className="hover:text-side-2 transition-colors">
            {t("service.breadcrumb_home")}
          </NavLink>
          <Icon icon="mdi:chevron-left" className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          <NavLink to={`/${lang}/services`} className="hover:text-side-2 transition-colors">
            {t("service.breadcrumb_services")}
          </NavLink>
          <Icon icon="mdi:chevron-left" className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          <span className="text-side-2 font-bold">{service?.label}</span>
        </nav>

        <div
          className="flex items-center gap-4 mb-4 opacity-0 animate-fade-in-up"
          style={{ animationDelay: "200ms" }}
        >
          <div className="bg-side-2/20 backdrop-blur-sm p-3 rounded-full border border-side-2/30">
            <Icon icon={service?.icon || ""} className="w-8 h-8 text-side-2" />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold font-primary text-white leading-tight">
            {service?.label}
          </h1>
        </div>

        <p
          className="text-white/70 font-secondary text-lg md:text-xl max-w-3xl leading-relaxed opacity-0 animate-fade-in-up"
          style={{ animationDelay: "400ms" }}
        >
          {service?.overview}
        </p>
      </div>
    </section>
  );
}
