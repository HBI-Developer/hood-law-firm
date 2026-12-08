import { Icon } from "@iconify/react";
import { useEffect, useRef } from "react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router";
import { ANIMATION_DURATION } from "~/constants";
import { changeLanguageSequenced } from "~/i18n/language";
import { setLanguage } from "~/store/slices/language";
import { markPendingNavigation } from "~/store/slices/loading";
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
    switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    toggleLanguage = () => {
      const newLang: Locale = lang === "ar" ? "en" : "ar";

      if (switchTimer.current !== null) clearTimeout(switchTimer.current);
      // Close the mobile drawer first and let its exit animation finish.
      // Closing only after navigation can leave the overlay cover behind
      // while the panel itself is already hidden.
      close?.();
      // Show the loading overlay first; switch language only once it has
      // fully faded in, rather than at the same moment it appears.
      dispatch(markPendingNavigation());
      switchTimer.current = setTimeout(() => {
        switchTimer.current = null;
        dispatch(setLanguage(newLang));
        ignorePromise(changeLanguageSequenced(i18n, newLang), "changeLanguage");
        localStorage.setItem("i18nextLng", newLang);
        void navigate(location.pathname.replace(/^\/[^/]+/, `/${newLang}`) + location.search);
      }, ANIMATION_DURATION);
    };

  useEffect(
    () => () => {
      if (switchTimer.current !== null) clearTimeout(switchTimer.current);
    },
    [],
  );

  return (
    <Button
      onPress={toggleLanguage}
      className={`
        flex min-h-11 items-center justify-center gap-2 px-4 py-2 font-secondary rounded-lg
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
