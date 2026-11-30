import { Icon } from "@iconify/react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import type { loader } from "../../index";

export default function WhyChooseUsSection() {
  const { whyChooseUs } = useLoaderData<typeof loader>(),
    { t } = useTranslation();

  return (
    <section className="py-20 px-6 bg-stone-100">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <span className="inline-block text-side-2-ink font-primary tracking-[0.2em] text-xs font-bold uppercase mb-4">
            {t("service.why_choose_us")}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold font-primary text-secondary">
            {t("service.why_choose_us")}
          </h2>
          <div className="w-20 h-1 bg-side-2 mx-auto mt-4 rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {whyChooseUs.map((item, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: static content lists, never reordered
              key={index}
              className="bg-white rounded-2xl p-10 text-center shadow-sm hover:shadow-xl transition-all duration-500 border border-stone-100 group"
            >
              <div className="bg-side-2/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-side-2 transition-colors duration-500">
                <Icon
                  icon={item.icon}
                  className="w-10 h-10 text-side-2 group-hover:text-white transition-colors duration-500"
                />
              </div>
              <h3 className="text-xl font-bold font-primary text-secondary mb-4">{item.title}</h3>
              <p className="text-stone-500 font-secondary leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
