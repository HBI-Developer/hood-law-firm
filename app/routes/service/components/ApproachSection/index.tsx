import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import type { loader } from "../../index";

export default function ApproachSection() {
  const { processSteps } = useLoaderData<typeof loader>(),
    { t } = useTranslation();

  return (
    <section className="py-20 px-6 bg-secondary">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <span className="inline-block text-side-2 font-primary tracking-[0.2em] text-xs font-bold uppercase mb-4">
            {t("service.our_approach")}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold font-primary text-white">
            {t("service.our_approach")}
          </h2>
          <div className="w-20 h-1 bg-side-2 mx-auto mt-4 rounded-full" />
        </div>

        <div className="relative">
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-white/10 hidden lg:block" />

          <div className="space-y-12 lg:space-y-0">
            {processSteps.map((step, index) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: static content lists, never reordered
                key={index}
                className={`relative flex flex-col lg:flex-row items-center gap-8 lg:gap-0 ${
                  index % 2 === 0 ? "" : "lg:flex-row-reverse"
                } ${index > 0 ? "lg:mt-12" : ""}`}
              >
                <div
                  className={`flex-1 ${
                    index % 2 === 0 ? "lg:text-end lg:pe-16" : "lg:text-start lg:ps-16"
                  }`}
                >
                  <h3 className="text-2xl font-bold font-primary text-white mb-3">{step.title}</h3>
                  <p className="text-white/60 font-secondary text-lg leading-relaxed max-w-md mx-auto lg:mx-0">
                    {step.description}
                  </p>
                </div>

                <div className="relative z-10 shrink-0 order-first lg:order-0">
                  <div className="w-16 h-16 bg-side-2 rounded-full flex items-center justify-center shadow-lg shadow-side-2/30">
                    <span className="text-secondary font-bold font-primary text-2xl">
                      {step.number}
                    </span>
                  </div>
                </div>

                <div className="flex-1 hidden lg:block" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
