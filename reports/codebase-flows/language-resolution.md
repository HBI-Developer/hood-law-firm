# Server Language Resolution

> Flow id: `language-resolution` · Diagram: [`graphs/language-resolution.png`](graphs/language-resolution.png) · Mermaid source: [`graphs/language-resolution.mmd`](graphs/language-resolution.mmd)

## Entry point

- app/root.tsx loader
- any route loader via getFixedT(request, url)

## Associated files

- `app/constants.ts`
- `app/i18n/server.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `NAV_LINKS` | `app/constants.ts` |
| `LEGAL_LINKS` | `app/constants.ts` |
| `PHONE_NUMBER` | `app/constants.ts` |
| `ANIMATION_DURATION` | `app/constants.ts` |
| `DEFAULT_LANGUAGE` | `app/constants.ts` |
| `SUPPORTED_LANGUAGES` | `app/constants.ts` |
| `MAP_LINK` | `app/constants.ts` |
| `EMBED_MAP_LINK` | `app/constants.ts` |
| `JOB_TYPES` | `app/constants.ts` |
| `CHECK_CONTACT_FIELDS_SCHEMA` | `app/constants.ts` |
| `CHECK_JOB_APPLICATION_SCHEMA` | `app/constants.ts` |
| `MAXIMUM_PDF_RESUME_SIZE` | `app/constants.ts` |
| `ARTICLES_IN_PAGE` | `app/constants.ts` |
| `CAREERS_IN_PAGE` | `app/constants.ts` |
| `getLang` | `app/i18n/server.ts` |
| `getFixedT` | `app/i18n/server.ts` |

## Execution flow diagram

```text
ENTRY: app/root.tsx loader
  also: any route loader via getFixedT(request, url)
+-- getLang(request, url) collects candidates in order: URL path segment [1], ?lng= query param, locale cookie
+-- First candidate present in SUPPORTED_LANGUAGES (ar/en) wins; unsupported segments are skipped, not fatal
+-- Fallback: Negotiator parses Accept-Language, @formatjs/intl-localematcher matches against supported list
+-- Ultimate fallback: DEFAULT_LANGUAGE ('en')
+-- getFixedT caches one i18n instance per locale (Map<Locale, Promise<TFunction>>); concurrent first requests share the init promise
+-- Failed init evicts itself from the cache so later requests retry instead of serving a poisoned promise
`- Root loader compares cookie value with resolved locale and Set-Cookie's it when different
`-- END

Error / edge branches:
  * No candidate + no Accept-Language -> 'en'
  * Accept-Language with no supported match -> matcher returns default 'en'
  * Cookie parse failure -> treated as absent (candidate skipped)
```

## Execution summary

1. getLang(request, url) collects candidates in order: URL path segment [1], ?lng= query param, locale cookie
2. First candidate present in SUPPORTED_LANGUAGES (ar/en) wins; unsupported segments are skipped, not fatal
3. Fallback: Negotiator parses Accept-Language, @formatjs/intl-localematcher matches against supported list
4. Ultimate fallback: DEFAULT_LANGUAGE ('en')
5. getFixedT caches one i18n instance per locale (Map<Locale, Promise<TFunction>>); concurrent first requests share the init promise
6. Failed init evicts itself from the cache so later requests retry instead of serving a poisoned promise
7. Root loader compares cookie value with resolved locale and Set-Cookie's it when different

Error / edge branches:

- No candidate + no Accept-Language -> 'en'
- Accept-Language with no supported match -> matcher returns default 'en'
- Cookie parse failure -> treated as absent (candidate skipped)

## Mermaid chart

```mermaid
flowchart TD
    S0["getLang(request, url) collects candidates in order: URL path segment [1]..."]
    S1["First candidate present in SUPPORTED_LANGUAGES (ar/en) wins; unsupported..."]
    S2["Fallback: Negotiator parses Accept-Language, @formatjs/intl-localematche..."]
    S3["Ultimate fallback: DEFAULT_LANGUAGE ('en')"]
    S4["getFixedT caches one i18n instance per locale (Map<Locale, Promise<TFunc..."]
    S5["Failed init evicts itself from the cache so later requests retry instead..."]
    S6["Root loader compares cookie value with resolved locale and Set-Cookie's ..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["No candidate + no Accept-Language -> 'en'"]
    S6 -. edge .-> B1["Accept-Language with no supported match -> matcher returns default 'en'"]
    S6 -. edge .-> B2["Cookie parse failure -> treated as absent (candidate skipped)"]
```

Rendered image: [`graphs/language-resolution.png`](graphs/language-resolution.png) (regenerate with `mmdc -i graphs/language-resolution.mmd -o graphs/language-resolution.png`).

## Extraneous elements, observations & potentially missing steps

- localeCookie is defined in cookies.server.ts but assigned to cookies-viewed-articles flow; language-resolution reuses it.
- Three different resolution entry orders exist: getLang (path>query>cookie>header) is the single resolver, but client LanguageManager trusts root loader data — consistent by construction.
- getFixedT's per-locale cache never expires; memory is bounded by locale count (2), so this is intentional.
- Stryker disable comment in getLang: skipping matchLocale when header absent is behavior-identical because Negotiator yields [] and matcher returns the default.

## Tooling evidence

code2flow: getLang -> matchLocale, Negotiator.languages; cgc CALLS edges for getFixedT from every route loader.
