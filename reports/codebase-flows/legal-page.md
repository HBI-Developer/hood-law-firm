# Legal Page (terms/privacy/cookies)

> Flow id: `legal-page` · Diagram: [`graphs/legal-page.png`](graphs/legal-page.png) · Mermaid source: [`graphs/legal-page.mmd`](graphs/legal-page.mmd)

## Entry point

- app/routes/legal/index.tsx loader + TermsAndConditions (route ':lang/legal/:slug')

## Associated files

- `app/routes/legal/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `loader` | `app/routes/legal/index.tsx` |
| `meta` | `app/routes/legal/index.tsx` |
| `TermsAndConditions` | `app/routes/legal/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/legal/index.tsx loader + TermsAndConditions (route ':lang/legal/:slug')
+-- Loader: loadParsedArticle((l,s)=>hooddb.getLegal(l,s), lang, slug) — shared fetch/parse/404/500 semantics with article flow; getLegal defaults slug '404' when empty
+-- readingTime via calculateReadingTime; direction from lang; raw content stripped, contentDocument substituted
`- Renders ArticleHeader (title/readingTime/locale, no views/author) + ArticleContent in a plain article card
`-- END

Error / edge branches:
  * Unknown slug -> loadParsedArticle throws 404 -> root ErrorBoundary renders NotFound
```

## Execution summary

1. Loader: loadParsedArticle((l,s)=>hooddb.getLegal(l,s), lang, slug) — shared fetch/parse/404/500 semantics with article flow; getLegal defaults slug '404' when empty
2. readingTime via calculateReadingTime; direction from lang; raw content stripped, contentDocument substituted
3. Renders ArticleHeader (title/readingTime/locale, no views/author) + ArticleContent in a plain article card

Error / edge branches:

- Unknown slug -> loadParsedArticle throws 404 -> root ErrorBoundary renders NotFound

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader: loadParsedArticle((l,s)=>hooddb.getLegal(l,s), lang, slug) — sha..."]
    S1["readingTime via calculateReadingTime; direction from lang; raw content s..."]
    S2["Renders ArticleHeader (title/readingTime/locale, no views/author) + Arti..."]
    S0 --> S1
    S1 --> S2
    S2 --> END(["done"])
    S2 -. edge .-> B0["Unknown slug -> loadParsedArticle throws 404 -> root ErrorBoundary rende..."]
```

Rendered image: [`graphs/legal-page.png`](graphs/legal-page.png) (regenerate with `mmdc -i graphs/legal-page.mmd -o graphs/legal-page.png`).

## Extraneous elements, observations & potentially missing steps

- metaTags title argument is ` | ${t('footer.terms')}` — a suffix-only title template; combined with pageMetaTags t('title',{title}) yields e.g. 'Hood Bin Adel | Terms' style titles. Intentional but odd to read.
- Legal reuses article machinery wholesale (no view counting, no prev/next) — good reuse; loadParsedArticle generic is the seam.

## Tooling evidence

cgc: legal loader -> loadParsedArticle -> parseArticleContent.
