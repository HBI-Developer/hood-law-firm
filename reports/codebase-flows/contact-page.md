# Contact Page (shell)

> Flow id: `contact-page` · Diagram: [`graphs/contact-page.png`](graphs/contact-page.png) · Mermaid source: [`graphs/contact-page.mmd`](graphs/contact-page.mmd)

## Entry point

- app/routes/contact/index.tsx loader + Contact

## Associated files

- `app/routes/contact/components/ContactHero/index.tsx`
- `app/routes/contact/components/index.ts`
- `app/routes/contact/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `ContactHero` | `app/routes/contact/components/ContactHero/index.tsx` |
| `loader` | `app/routes/contact/index.tsx` |
| `meta` | `app/routes/contact/index.tsx` |
| `Contact` | `app/routes/contact/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/contact/index.tsx loader + Contact
+-- Loader: hooddb.getServices(lang) (cached) -> {services, servicesError, metaTags}
+-- Renders RecaptchaManager (GoogleReCaptchaProvider, VITE_SITE_API key) wrapping ContactHero + ConsultationForm
`- ConsultationForm reads services from loader data for the subject <select>; servicesError -> single fallback 'general-legal' option
`-- END

Error / edge branches:
  * Services DB error -> form still submittable with fallback subject option (graceful degradation)
```

## Execution summary

1. Loader: hooddb.getServices(lang) (cached) -> {services, servicesError, metaTags}
2. Renders RecaptchaManager (GoogleReCaptchaProvider, VITE_SITE_API key) wrapping ContactHero + ConsultationForm
3. ConsultationForm reads services from loader data for the subject <select>; servicesError -> single fallback 'general-legal' option

Error / edge branches:

- Services DB error -> form still submittable with fallback subject option (graceful degradation)

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader: hooddb.getServices(lang) (cached) -> {services, servicesError, m..."]
    S1["Renders RecaptchaManager (GoogleReCaptchaProvider, VITE_SITE_API key) wr..."]
    S2["ConsultationForm reads services from loader data for the subject <select..."]
    S0 --> S1
    S1 --> S2
    S2 --> END(["done"])
    S2 -. edge .-> B0["Services DB error -> form still submittable with fallback subject option..."]
```

Rendered image: [`graphs/contact-page.png`](graphs/contact-page.png) (regenerate with `mmdc -i graphs/contact-page.mmd -o graphs/contact-page.png`).

## Extraneous elements, observations & potentially missing steps

- RecaptchaManager key from import.meta.env.VITE_SITE_API — missing env renders provider with undefined key; executeRecaptcha then unavailable and form toasts recaptcha_not_ready (fail-visible, not fail-open).
- ContactErrorBoundary (route export) wraps RouteErrorBoundary with offlineHint variant.

## Tooling evidence

depcruise: contact/index -> RecaptchaManager, constants.server.
