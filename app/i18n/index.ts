import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "~/constants";
import ar from "./ar.json";
import en from "./en.json";

const resources = {
  ar: { translation: ar },
  en: { translation: en },
};

/** Fresh instance for a request so SSR renders in the resolved locale. */
export function createI18nInstance(locale: Locale = DEFAULT_LANGUAGE) {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    lng: locale,
    fallbackLng: DEFAULT_LANGUAGE,
    returnEmptyString: true,
    supportedLngs: Object.keys(SUPPORTED_LANGUAGES),
    interpolation: { escapeValue: false },
    resources,
  });
  return instance;
}
