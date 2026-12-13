# Article Page & View Counting

> Flow id: `article-view` · Diagram: [`graphs/article-view.png`](graphs/article-view.png) · Mermaid source: [`graphs/article-view.mmd`](graphs/article-view.mmd)

## Entry point

- app/routes/article/index.tsx loader + Article (route ':lang/article/:slug')

## Associated files

- `app/components/ArticleContent/index.tsx`
- `app/components/ReadingProgressBar/index.tsx`
- `app/routes/article/components/ArticleHeader/index.tsx`
- `app/routes/article/functions/getViews.ts`
- `app/routes/article/functions/loadParsedArticle.ts`
- `app/routes/article/index.tsx`
- `app/utils/calculateReadingTime.ts`
- `app/utils/getReadingTime.ts`
- `app/utils/parseArticleContent.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `ArticleContent` | `app/components/ArticleContent/index.tsx` |
| `resolveTextAlignClass (internal)` | `app/components/ArticleContent/index.tsx` |
| `renderMarks (internal)` | `app/components/ArticleContent/index.tsx` |
| `renderNode (internal)` | `app/components/ArticleContent/index.tsx` |
| `ReadingProgressBar` | `app/components/ReadingProgressBar/index.tsx` |
| `ArticleHeader` | `app/routes/article/components/ArticleHeader/index.tsx` |
| `getViews` | `app/routes/article/functions/getViews.ts` |
| `loadParsedArticle` | `app/routes/article/functions/loadParsedArticle.ts` |
| `loader` | `app/routes/article/index.tsx` |
| `meta` | `app/routes/article/index.tsx` |
| `Article` | `app/routes/article/index.tsx` |
| `formatDate (internal, in Article)` | `app/routes/article/index.tsx` |
| `calculateReadingTime` | `app/utils/calculateReadingTime.ts` |
| `countWords (internal)` | `app/utils/calculateReadingTime.ts` |
| `getReadingTime` | `app/utils/getReadingTime.ts` |
| `parseArticleContent` | `app/utils/parseArticleContent.ts` |

## Execution flow diagram

```text
ENTRY: app/routes/article/index.tsx loader + Article (route ':lang/article/:slug')
+-- Loader: loadParsedArticle((lang,slug)=>hooddb.getArticle, lang, slug) — fetch+parse shared with legal page; error->500 throw, missing->404 throw
+-- View counting: if tracking enabled and slug not in viewed cookie: rate-limit consume('article-view:'+ip,30/min); if dbWritable && allowed -> incrementArticleViews (atomic +1 RETURNING)
+-- On successful increment only: addViewedArticle + Set-Cookie signed list (failures keep stored count, no cookie)
+-- Prev/next via getPrevArticle/getNextArticle (createdAt,id total order); readingTime via calculateReadingTime(parsedContent) (200 wpm, depth-capped walk, min 1)
+-- Summary via getArticleSummary for meta description (150-char truncation); authorName localized (ar: nameAr; en: nameEn ?? nameAr); raw content/authorDetails stripped from payload, contentDocument substituted
`- Article renders ArticleHeader (ReadingProgressBar scroll listener rAF-throttled, getReadingTime localized string, getViews localized count, formatDate ar-QA/en-US), hero image, ArticleContent doc renderer, prev/next NavLink cards
`-- END

Error / edge branches:
  * Readonly DB (serverless bundle) -> no increment, no cookie, stored views served
  * Rate-limited or already-viewed -> skip increment silently
  * Malformed Tiptap JSON -> parseArticleContent null -> loader falls back to raw string contentDocument; ArticleContent renders raw text node
```

## Execution summary

1. Loader: loadParsedArticle((lang,slug)=>hooddb.getArticle, lang, slug) — fetch+parse shared with legal page; error->500 throw, missing->404 throw
2. View counting: if tracking enabled and slug not in viewed cookie: rate-limit consume('article-view:'+ip,30/min); if dbWritable && allowed -> incrementArticleViews (atomic +1 RETURNING)
3. On successful increment only: addViewedArticle + Set-Cookie signed list (failures keep stored count, no cookie)
4. Prev/next via getPrevArticle/getNextArticle (createdAt,id total order); readingTime via calculateReadingTime(parsedContent) (200 wpm, depth-capped walk, min 1)
5. Summary via getArticleSummary for meta description (150-char truncation); authorName localized (ar: nameAr; en: nameEn ?? nameAr); raw content/authorDetails stripped from payload, contentDocument substituted
6. Article renders ArticleHeader (ReadingProgressBar scroll listener rAF-throttled, getReadingTime localized string, getViews localized count, formatDate ar-QA/en-US), hero image, ArticleContent doc renderer, prev/next NavLink cards

Error / edge branches:

- Readonly DB (serverless bundle) -> no increment, no cookie, stored views served
- Rate-limited or already-viewed -> skip increment silently
- Malformed Tiptap JSON -> parseArticleContent null -> loader falls back to raw string contentDocument; ArticleContent renders raw text node

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader: loadParsedArticle((lang,slug)=>hooddb.getArticle, lang, slug) — ..."]
    S1["View counting: if tracking enabled and slug not in viewed cookie: rate-l..."]
    S2["On successful increment only: addViewedArticle + Set-Cookie signed list ..."]
    S3["Prev/next via getPrevArticle/getNextArticle (createdAt,id total order); ..."]
    S4["Summary via getArticleSummary for meta description (150-char truncation)..."]
    S5["Article renders ArticleHeader (ReadingProgressBar scroll listener rAF-th..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> END(["done"])
    S5 -. edge .-> B0["Readonly DB (serverless bundle) -> no increment, no cookie, stored views..."]
    S5 -. edge .-> B1["Rate-limited or already-viewed -> skip increment silently"]
    S5 -. edge .-> B2["Malformed Tiptap JSON -> parseArticleContent null -> loader falls back t..."]
```

Rendered image: [`graphs/article-view.png`](graphs/article-view.png) (regenerate with `mmdc -i graphs/article-view.mmd -o graphs/article-view.png`).

## Extraneous elements, observations & potentially missing steps

- ArticleContent renderer: depth cap 20, heading levels shifted to start at h2, safeHref/safeImageSrc/safeTarget allowlists (http/https/mailto/root-relative; data:image raster+svg), readableInlineColor darkens colors to 4.5:1 contrast (max 20 darken iterations). React escapes text — no dangerouslySetInnerHTML here.
- formatDate defined inside Article component (recreated per render) — trivial cost, but ArticleHeader receives it as prop.
- View increment happens in a GET loader (side-effect on navigation) — prefetching/special requests could inflate counts; rate limit + cookie mitigate.

## Tooling evidence

0x profile: two real article slugs requested, both 200, increment path exercised in dev (writable DB). cgc: article loader is the largest CALLS hub.
