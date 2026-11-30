import { Icon } from "@iconify/react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router";
import { setLanguage } from "~/store/slices/language";
import { isLoading } from "~/store/slices/loading";
import { ignorePromise } from "~/utils/promises";

export default function LanguageSwitcher({
  fullWidth,
  close,
}: {
  fullWidth?: boolean;
  close?: () => void;
}) {
  const { i18n } = useTranslation(),
    { lang } = useParams(),
    location = useLocation(),
    navigate = useNavigate(),
    dispatch = useDispatch(),
    toggleLanguage = () => {
      const newLang: Locale = lang === "ar" ? "en" : "ar";

      dispatch(isLoading());
      dispatch(setLanguage(newLang));
      ignorePromise(i18n.changeLanguage(newLang), "changeLanguage");
      localStorage.setItem("i18nextLng", newLang);
      void navigate(location.pathname.replace(/^\/[^/]+/, `/${newLang}`) + location.search);
      close?.();
    };

  return (
    <Button
      onPress={toggleLanguage}
      className={`
        flex items-center justify-center gap-2 px-4 py-2 font-secondary rounded-lg
        transition-all duration-300 border border-side-2/30
        hover:bg-side-2 hover:text-secondary hover:shadow-md
        ${fullWidth ? "w-full text-lg py-4 bg-side-2/10" : "text-sm"}
      `}
    >
      <Icon icon="lucide:languages" width="18" />
      {lang === "ar" ? "English" : "عربي"}
    </Button>
  );
}
