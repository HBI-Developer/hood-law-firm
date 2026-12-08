import { match as matchLocale } from "@formatjs/intl-localematcher";
import type { TFunction } from "i18next";
import i18next from "i18next";
import Negotiator from "negotiator";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "~/constants";
import { localeCookie } from "~/cookies.server";
import arTranslation from "./ar.json";
import enTranslation from "./en.json";

const supportedLanguages = Object.keys(SUPPORTED_LANGUAGES);

/**
 * Single locale resolver: first supported value among the URL path, the
 * `lng` query parameter and the cookie, then Accept-Language. An unsupported
 * path segment no longer blocks a valid cookie/query value.
 */
export async function getLang(request: Request, url?: URL): Promise<Locale> {
  const currentUrl = url ?? new URL(request.url),
    candidates = [
      currentUrl.pathname.split("/")[1],
      currentUrl.searchParams.get("lng"),
      (await localeCookie.parse(request.headers.get("Cookie"))) as string | null,
    ];

  for (const candidate of candidates) {
    if (candidate && supportedLanguages.includes(candidate)) return candidate as Locale;
  }

  const acceptLanguage = request.headers.get("Accept-Language");
  // Stryker disable next-line ConditionalExpression: with no header, Negotiator yields [] and matchLocale returns the same default
  if (acceptLanguage) {
    const requested = new Negotiator({
      headers: { "accept-language": acceptLanguage },
    }).languages();
    return matchLocale(requested, supportedLanguages, DEFAULT_LANGUAGE) as Locale;
  }

  return DEFAULT_LANGUAGE;
}

const instances = new Map<Locale, Promise<TFunction>>();

/** Cached translator per locale — cache the promise so concurrent first
 * requests for one locale share a single initialization. */
export async function getFixedT(request: Request, url?: URL): Promise<TFunction> {
  const locale = await getLang(request, url);
  let instance = instances.get(locale);

  if (!instance) {
    instance = i18next.createInstance().init({
      lng: locale,
      fallbackLng: DEFAULT_LANGUAGE,
      returnEmptyString: true,
      resources: {
        en: { translation: enTranslation },
        ar: { translation: arTranslation },
      },
    });
    instances.set(locale, instance);
    // A failed init must not poison the cache for later requests.
    void instance.catch(() => instances.delete(locale));
  }

  return instance;
}
