import { Icon } from "@iconify/react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import type { loader } from "../../index";

export default function FeaturesSection() {
  const { features } = useLoaderData<typeof loader>(),
    { t } = useTranslation();

  return (
    <section className="py-20 px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <span className="inline-block text-side-2-ink font-primary tracking-[0.2em] text-xs font-bold uppercase mb-4">
            {t("service.key_features")}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold font-primary text-secondary">
            {t("service.key_features")}
          </h2>
          <div className="w-20 h-1 bg-side-2 mx-auto mt-4 rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: static content lists, never reordered
              key={index}
              className="group bg-stone-50 rounded-2xl p-8 border border-stone-100 hover:border-side-2/30 hover:shadow-xl hover:shadow-side-2/5 transition-all duration-500 hover:-translate-y-1"
            >
              <div className="bg-secondary w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:bg-side-2 transition-colors duration-500">
                <Icon icon={feature.icon} className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold font-primary text-secondary mb-3">
                {feature.title}
              </h3>
              <p className="text-stone-500 font-secondary leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
