import { Icon } from "@iconify/react";
import { useTranslation } from "react-i18next";
import { useRevalidator } from "react-router";

export default function CareersHero() {
  const { t } = useTranslation(),
    revalidator = useRevalidator(),
    isLoading = revalidator.state === "loading",
    handleRefresh = () => revalidator.revalidate();

  return (
    <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
      <div className="text-center md:text-right md:rtl:text-right md:ltr:text-left">
        <h1 className="text-4xl md:text-5xl font-bold text-secondary mb-4 font-primary">
          {t("careers.heading") || "انضم إلى فريقنا"}
        </h1>
        <p className="text-lg text-secondary/80 max-w-2xl font-secondary">
          {t("careers.describe") ||
            "نبحث دائماً عن الموهوبين والشغوفين في المجال القانوني ليصنعوا معنا الفرق."}
        </p>
      </div>

      <button
        type="button"
        onClick={handleRefresh}
        disabled={isLoading}
        className={`
          flex items-center gap-2 px-6 py-3 rounded-sm
          bg-side-2 text-secondary font-bold
          shadow-md hover:shadow-lg hover:bg-white
          transition-all duration-300
          ${isLoading ? "opacity-70 cursor-wait" : ""}
        `}
      >
        <Icon
          icon="heroicons:arrow-path"
          className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`}
        />
        <span className="font-secondary tracking-wide text-lg">
          {isLoading
            ? t("careers.refreshing") || "جاري التحديث..."
            : t("careers.refresh") || "تحديث البيانات"}
        </span>
      </button>
    </div>
  );
}
