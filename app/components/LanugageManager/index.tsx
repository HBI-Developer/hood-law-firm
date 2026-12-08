import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate, useParams, useRouteLoaderData } from "react-router";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "~/constants";
import { changeLanguageSequenced } from "~/i18n/language";
import { setLanguage } from "~/store/slices/language";
import { ignorePromise } from "~/utils/promises";

/** Keeps Redux, i18next, localStorage and the document tag on one locale. */
export default function LanguageManager({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation(),
    { lang } = useParams(),
    navigate = useNavigate(),
    location = useLocation(),
    dispatch = useDispatch(),
    rootData = useRouteLoaderData("root") as { locale?: Locale } | undefined,
    targetLang: Locale = rootData?.locale ?? DEFAULT_LANGUAGE;

  useEffect(() => {
    dispatch(setLanguage(targetLang));
    if (i18n.language !== targetLang) {
      ignorePromise(changeLanguageSequenced(i18n, targetLang), "changeLanguage");
    }
    localStorage.setItem("i18nextLng", targetLang);
    document.documentElement.dir = SUPPORTED_LANGUAGES[targetLang].direction;
    document.documentElement.lang = targetLang;
  }, [targetLang, dispatch, i18n]);

  // The root path is not localized; send it to the resolved language once.
  useEffect(() => {
    if (!lang && location.pathname === "/") {
      void navigate(`/${targetLang}`, { replace: true });
    }
  }, [lang, location.pathname, targetLang, navigate]);

  return <>{children}</>;
}
