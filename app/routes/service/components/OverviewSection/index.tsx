import { Icon } from "@iconify/react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import type { loader } from "../../index";

export default function OverviewSection() {
  const { service } = useLoaderData<typeof loader>(),
    { t } = useTranslation();

  return (
    <section className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-12 items-start">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1 h-10 bg-side-2 rounded-full" />
              <h2 className="text-3xl md:text-4xl font-bold font-primary text-secondary">
                {t("service.overview_title")}
              </h2>
            </div>
            {service?.description.split("\n\n").map((para, i) => (
              <p
                // biome-ignore lint/suspicious/noArrayIndexKey: static content lists, never reordered
                key={i}
                className="text-stone-600 font-secondary text-lg leading-relaxed mb-6 text-justify"
              >
                {para}
              </p>
            ))}
          </div>
          <div className="lg:w-100 shrink-0">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <img
                src={service?.image}
                alt={service?.label}
                className="w-full h-87.5 object-cover"
                loading="lazy"
                decoding="async"
              />
              <div className="absolute inset-0 bg-linear-to-t from-secondary/60 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="flex items-center gap-3">
                  <Icon icon={service?.icon || ""} className="w-8 h-8 text-side-2" />
                  <span className="text-white font-bold font-primary text-xl">
                    {service?.label}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
