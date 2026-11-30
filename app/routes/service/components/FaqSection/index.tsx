import { Icon } from "@iconify/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import type { loader } from "../../index";

export default function FaqSection() {
  const { faqs } = useLoaderData<typeof loader>(),
    { t } = useTranslation(),
    [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null),
    toggleFaq = (index: number) => {
      setOpenFaqIndex(openFaqIndex === index ? null : index);
    };

  return (
    <section className="py-20 px-6 bg-white">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <span className="inline-block text-side-2-ink font-primary tracking-[0.2em] text-xs font-bold uppercase mb-4">
            {t("service.faq_title")}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold font-primary text-secondary">
            {t("service.faq_title")}
          </h2>
          <div className="w-20 h-1 bg-side-2 mx-auto mt-4 rounded-full" />
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: static content lists, never reordered
              key={index}
              className="border border-stone-200 rounded-xl overflow-hidden transition-all duration-300"
            >
              <button
                type="button"
                onClick={() => toggleFaq(index)}
                className={`w-full flex items-center justify-between p-6 text-start cursor-pointer transition-colors duration-300 ${
                  openFaqIndex === index
                    ? "bg-secondary text-white"
                    : "bg-white hover:bg-stone-50 text-secondary"
                }`}
              >
                <span className="font-bold font-primary text-lg pe-4">{faq.question}</span>
                <Icon
                  icon="mdi:chevron-down"
                  className={`w-6 h-6 shrink-0 transition-transform duration-300 ${
                    openFaqIndex === index ? "rotate-180" : ""
                  } ${openFaqIndex === index ? "text-side-2" : "text-stone-400"}`}
                />
              </button>
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  openFaqIndex === index ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                }`}
              >
                <p className="p-6 pt-2 text-stone-600 font-secondary text-lg leading-relaxed bg-stone-50 border-t border-stone-100">
                  {faq.answer}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
