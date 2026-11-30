import { match as matchLocale } from "@formatjs/intl-localematcher";
import type { TFunction } from "i18next";
import i18next from "i18next";
import Negotiator from "negotiator";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "~/constants";
import { localeCookie } from "~/cookies.server";
import arTranslation from "./ar.json";
import enTranslation from "./en.json";

const supportedLanguages = Object.keys(SUPPORTED_LANGUAGES);

/** Single locale resolver for URL, query string, cookie and Accept-Language. */
export async function getLang(request: Request, url?: URL): Promise<Locale> {
  const currentUrl = url ?? new URL(request.url),
    fromUrl = currentUrl.pathname.split("/")[1] || currentUrl.searchParams.get("lng"),
    fromCookie = await localeCookie.parse(request.headers.get("Cookie")),
    candidate = fromUrl || fromCookie;

  if (candidate && supportedLanguages.includes(candidate)) return candidate as Locale;

  const acceptLanguage = request.headers.get("Accept-Language");
  if (acceptLanguage) {
    const requested = new Negotiator({
      headers: { "accept-language": acceptLanguage },
    }).languages();
    return matchLocale(requested, supportedLanguages, DEFAULT_LANGUAGE) as Locale;
  }

  return DEFAULT_LANGUAGE;
}

const instances = new Map<Locale, TFunction>();

/** Cached translator per locale — one instance per language, not per request. */
export async function getFixedT(request: Request, url?: URL): Promise<TFunction> {
  const locale = await getLang(request, url),
    cached = instances.get(locale);
  if (cached) return cached;

  const instance = i18next.createInstance();
  await instance.init({
    lng: locale,
    fallbackLng: DEFAULT_LANGUAGE,
    returnEmptyString: true,
    resources: {
      en: { translation: enTranslation },
      ar: { translation: arTranslation },
    },
  });
  instances.set(locale, instance.t);
  return instance.t;
}
