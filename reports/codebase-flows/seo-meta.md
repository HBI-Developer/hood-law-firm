# SEO Meta Tags

> Flow id: `seo-meta` · Diagram: [`graphs/seo-meta.png`](graphs/seo-meta.png) · Mermaid source: [`graphs/seo-meta.mmd`](graphs/seo-meta.mmd)

## Entry point

- every route loader returns metaTags; route `meta = createMeta` export

## Associated files

- `app/utils/meta.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `pageMetaTags` | `app/utils/meta.ts` |
| `createMeta` | `app/utils/meta.ts` |

## Execution flow diagram

```text
ENTRY: every route loader returns metaTags; route `meta = createMeta` export
+-- Loader builds metaTags via pageMetaTags(t, title, description) — title templated through t('title', {title})
+-- createMeta receives loaderData.metaTags and emits [{title}, {name:'description', content}]
+-- No loaderData (error boundary render) -> fallback [{title: 'Law Firm'}]
+-- Home/service loaders hand-build metaTags objects instead of pageMetaTags (same shape, duplicated construction)
`- Article loader truncates summary to 150 chars + '...' for the description
`-- END

Error / edge branches:
  * loaderData undefined -> generic title only, no description tag
```

## Execution summary

1. Loader builds metaTags via pageMetaTags(t, title, description) — title templated through t('title', {title})
2. createMeta receives loaderData.metaTags and emits [{title}, {name:'description', content}]
3. No loaderData (error boundary render) -> fallback [{title: 'Law Firm'}]
4. Home/service loaders hand-build metaTags objects instead of pageMetaTags (same shape, duplicated construction)
5. Article loader truncates summary to 150 chars + '...' for the description

Error / edge branches:

- loaderData undefined -> generic title only, no description tag

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader builds metaTags via pageMetaTags(t, title, description) — title t..."]
    S1["createMeta receives loaderData.metaTags and emits [{title}, {name:'descr..."]
    S2["No loaderData (error boundary render) -> fallback [{title: 'Law Firm'}]"]
    S3["Home/service loaders hand-build metaTags objects instead of pageMetaTags..."]
    S4["Article loader truncates summary to 150 chars + '...' for the descriptio..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["loaderData undefined -> generic title only, no description tag"]
```

Rendered image: [`graphs/seo-meta.png`](graphs/seo-meta.png) (regenerate with `mmdc -i graphs/seo-meta.mmd -o graphs/seo-meta.png`).

## Extraneous elements, observations & potentially missing steps

- Inconsistent construction: home/service hand-roll {title, description} while other routes use pageMetaTags — functionally identical, maintenance wart.
- Legal page title template is ` | ${t('footer.terms')}` (leading separator) — produces 'Title | Terms...' style titles; verify this is intended brand format.
- createMeta fallback title 'Law Firm' is not localized.

## Tooling evidence

cgc: createMeta/pageMetaTags called from all 9 route modules (CALLS edges).
