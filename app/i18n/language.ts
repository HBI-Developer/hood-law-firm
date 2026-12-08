import type { i18n as I18nInstance } from "i18next";

let latestRequest = 0,
  latestLanguage: Locale | null = null;

/**
 * Keeps the last requested locale as the final one. A caller can skip
 * changeLanguage when i18n.language already matches, while an older pending
 * call is still about to land — so re-apply the newest request afterwards.
 */
export async function changeLanguageSequenced(i18n: I18nInstance, lang: Locale): Promise<void> {
  // Stryker disable next-line UpdateOperator: only equality between request ids is observed, so decrementing also yields unique ids
  const request = ++latestRequest;
  latestLanguage = lang;

  if (i18n.language === lang) return;

  await i18n.changeLanguage(lang);

  // A stale request implies a newer call recorded its language above.
  if (request !== latestRequest && i18n.language !== latestLanguage) {
    await i18n.changeLanguage(latestLanguage as Locale);
  }
}
