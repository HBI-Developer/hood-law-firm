import { useTranslation } from "react-i18next";

export default function BlogHeader() {
  const { t } = useTranslation();

  return (
    <header className="mb-12 text-center">
      <h1 className="text-4xl md:text-5xl font-bold text-secondary mb-4">{t("blog.heading")}</h1>
      <p className="text-gray-600 max-w-2xl mx-auto text-lg">{t("blog.describe")}</p>
    </header>
  );
}
