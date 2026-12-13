# Services Listing Page

> Flow id: `services-page` · Diagram: [`graphs/services-page.png`](graphs/services-page.png) · Mermaid source: [`graphs/services-page.mmd`](graphs/services-page.mmd)

## Entry point

- app/routes/services/index.tsx loader + Services

## Associated files

- `app/routes/services/components/ServicesHero/index.tsx`
- `app/routes/services/components/ServicesSection/index.tsx`
- `app/routes/services/components/index.ts`
- `app/routes/services/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `ServicesHero` | `app/routes/services/components/ServicesHero/index.tsx` |
| `ServicesSection` | `app/routes/services/components/ServicesSection/index.tsx` |
| `loader` | `app/routes/services/index.tsx` |
| `meta` | `app/routes/services/index.tsx` |
| `Services` | `app/routes/services/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/services/index.tsx loader + Services
+-- Loader: hooddb.getServices(lang) (cached list) -> {services, servicesError, metaTags}
+-- Renders ServicesHero + ServicesSection
`- ServicesSection reads loader data: error -> DataErrorState(retry), empty -> DataEmptyState, else service cards linking to /:lang/service/:slug
`-- END

Error / edge branches:
  * DB error/empty -> same Data*State pattern as home sections
```

## Execution summary

1. Loader: hooddb.getServices(lang) (cached list) -> {services, servicesError, metaTags}
2. Renders ServicesHero + ServicesSection
3. ServicesSection reads loader data: error -> DataErrorState(retry), empty -> DataEmptyState, else service cards linking to /:lang/service/:slug

Error / edge branches:

- DB error/empty -> same Data*State pattern as home sections

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader: hooddb.getServices(lang) (cached list) -> {services, servicesErr..."]
    S1["Renders ServicesHero + ServicesSection"]
    S2["ServicesSection reads loader data: error -> DataErrorState(retry), empty..."]
    S0 --> S1
    S1 --> S2
    S2 --> END(["done"])
    S2 -. edge .-> B0["DB error/empty -> same Data*State pattern as home sections"]
```

Rendered image: [`graphs/services-page.png`](graphs/services-page.png) (regenerate with `mmdc -i graphs/services-page.mmd -o graphs/services-page.png`).

## Extraneous elements, observations & potentially missing steps

- ServicesSection both renders list and handles its own error/empty states (no shared list component with blog/careers — pattern duplicated 3x).

## Tooling evidence

cgc CALLS: services loader -> getServices.
