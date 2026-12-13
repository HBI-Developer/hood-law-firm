# Service Detail Page

> Flow id: `service-detail` · Diagram: [`graphs/service-detail.png`](graphs/service-detail.png) · Mermaid source: [`graphs/service-detail.mmd`](graphs/service-detail.mmd)

## Entry point

- app/routes/service/index.tsx loader + Service (route ':lang/service/:slug')

## Associated files

- `app/routes/service/components/ApproachSection/index.tsx`
- `app/routes/service/components/CtaSection/index.tsx`
- `app/routes/service/components/FaqSection/index.tsx`
- `app/routes/service/components/FeaturesSection/index.tsx`
- `app/routes/service/components/OverviewSection/index.tsx`
- `app/routes/service/components/ServiceHero/index.tsx`
- `app/routes/service/components/WhyChooseUsSection/index.tsx`
- `app/routes/service/components/index.ts`
- `app/routes/service/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `ApproachSection` | `app/routes/service/components/ApproachSection/index.tsx` |
| `CtaSection` | `app/routes/service/components/CtaSection/index.tsx` |
| `FaqSection` | `app/routes/service/components/FaqSection/index.tsx` |
| `FeaturesSection` | `app/routes/service/components/FeaturesSection/index.tsx` |
| `OverviewSection` | `app/routes/service/components/OverviewSection/index.tsx` |
| `ServiceHero` | `app/routes/service/components/ServiceHero/index.tsx` |
| `WhyChooseUsSection` | `app/routes/service/components/WhyChooseUsSection/index.tsx` |
| `loader` | `app/routes/service/index.tsx` |
| `meta` | `app/routes/service/index.tsx` |
| `Service` | `app/routes/service/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/service/index.tsx loader + Service (route ':lang/service/:slug')
+-- Loader: hooddb.getService(lang||'en', slug) -> [service, serviceError]
+-- Missing service AND no DB error -> throw data 404 (only route loader besides article/legal that throws 404 for not-found entity; blog/careers redirect instead)
+-- JSON text columns parsed unguarded: features, process->processSteps, reasons->whyChooseUs, faq->faqs via JSON.parse(service?.x || '[]')
+-- Component: serviceError -> ErrorView with onRetry = window.location.reload(); else Hero/Overview/Features/Approach/WhyChooseUs/Faq/Cta sections read loader data via hooks
`- metaTags title: t('title', {title: label||'service'}); description: overview || t('about.description')
`-- END

Error / edge branches:
  * DB error (serviceError=true, service undefined) -> ErrorView (NOT 404) — missing-vs-error distinction preserved
  * Malformed JSON column -> JSON.parse throws -> root ErrorBoundary 500 (see observations)
```

## Execution summary

1. Loader: hooddb.getService(lang||'en', slug) -> [service, serviceError]
2. Missing service AND no DB error -> throw data 404 (only route loader besides article/legal that throws 404 for not-found entity; blog/careers redirect instead)
3. JSON text columns parsed unguarded: features, process->processSteps, reasons->whyChooseUs, faq->faqs via JSON.parse(service?.x || '[]')
4. Component: serviceError -> ErrorView with onRetry = window.location.reload(); else Hero/Overview/Features/Approach/WhyChooseUs/Faq/Cta sections read loader data via hooks
5. metaTags title: t('title', {title: label||'service'}); description: overview || t('about.description')

Error / edge branches:

- DB error (serviceError=true, service undefined) -> ErrorView (NOT 404) — missing-vs-error distinction preserved
- Malformed JSON column -> JSON.parse throws -> root ErrorBoundary 500 (see observations)

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader: hooddb.getService(lang||'en', slug) -> [service, serviceError]"]
    S1["Missing service AND no DB error -> throw data 404 (only route loader bes..."]
    S2["JSON text columns parsed unguarded: features, process->processSteps, rea..."]
    S3["Component: serviceError -> ErrorView with onRetry = window.location.relo..."]
    S4["metaTags title: t('title', {title: label||'service'}); description: over..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["DB error (serviceError=true, service undefined) -> ErrorView (NOT 404) —..."]
    S4 -. edge .-> B1["Malformed JSON column -> JSON.parse throws -> root ErrorBoundary 500 (se..."]
```

Rendered image: [`graphs/service-detail.png`](graphs/service-detail.png) (regenerate with `mmdc -i graphs/service-detail.mmd -o graphs/service-detail.png`).

## Extraneous elements, observations & potentially missing steps

- POTENTIALLY MISSING STEP: JSON.parse on DB text columns is unguarded — one malformed row 500s the whole page. A safeParse-with-fallback (like parseArticleContent) would degrade to empty sections.
- handleRetry does a full window.location.reload() instead of a router revalidator — heavier than needed, loses SPA state.
- Section components consume useLoaderData independently (no props drilling) — each re-reads the same loader payload; consistent pattern across blog/article too.

## Tooling evidence

cgc/complexity: service loader JSON.parse x4 visible in code2flow calls.
