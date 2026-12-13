# Blog Listing & Pagination

> Flow id: `blog-listing` · Diagram: [`graphs/blog-listing.png`](graphs/blog-listing.png) · Mermaid source: [`graphs/blog-listing.mmd`](graphs/blog-listing.mmd)

## Entry point

- app/routes/blog/index.tsx loader + Blog (route ':lang/blog/:page?')
- app/utils/parsePageParam.ts

## Associated files

- `app/routes/blog/components/ArticleCard/index.tsx`
- `app/routes/blog/components/ArticleList/index.tsx`
- `app/routes/blog/components/BlogHeader/index.tsx`
- `app/routes/blog/components/BlogPagination/index.tsx`
- `app/routes/blog/components/SkeletonCard/index.tsx`
- `app/routes/blog/components/index.ts`
- `app/routes/blog/functions/getArticleSummary.ts`
- `app/routes/blog/functions/getPaginationRange.ts`
- `app/routes/blog/index.tsx`
- `app/utils/parsePageParam.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `ArticleCard` | `app/routes/blog/components/ArticleCard/index.tsx` |
| `ArticleList` | `app/routes/blog/components/ArticleList/index.tsx` |
| `BlogHeader` | `app/routes/blog/components/BlogHeader/index.tsx` |
| `BlogPagination` | `app/routes/blog/components/BlogPagination/index.tsx` |
| `SkeletonCard` | `app/routes/blog/components/SkeletonCard/index.tsx` |
| `getArticleSummary` | `app/routes/blog/functions/getArticleSummary.ts` |
| `getPaginationRange` | `app/routes/blog/functions/getPaginationRange.ts` |
| `loader` | `app/routes/blog/index.tsx` |
| `meta` | `app/routes/blog/index.tsx` |
| `Blog` | `app/routes/blog/index.tsx` |
| `parsePageParam` | `app/utils/parsePageParam.ts` |

## Execution flow diagram

```text
ENTRY: app/routes/blog/index.tsx loader + Blog (route ':lang/blog/:page?')
  also: app/utils/parsePageParam.ts
+-- parsePageParam(params.page): digits-only, safe integer >=1, else null -> redirect /:lang/blog (no page)
+-- getLang + getFixedT resolve locale; hooddb.getArticlesPage(locale, page, ARTICLES_IN_PAGE=6) — count+rows in one transaction
+-- pageError -> throw 500 data (blog has ErrorBoundary export); page > totalPages -> redirect to page 1
+-- Loader returns {articles, totalPages, currentPage, metaTags}; components read via useLoaderData
+-- ArticleList: navigation loading state -> 6 SkeletonCards; else ArticleCards (image, title, localized date/views via getViews-style formatting in card, summary)
+-- Summaries: getArticleSummary(parsedDoc) joins first 3 non-empty paragraph texts, fallback flatten-all-text slice 200
`- BlogPagination: getPaginationRange(current,total) builds [1, ..., cur-1, cur, cur+1, ..., total] with single-gap fill (i-l===2 -> insert l+1 instead of dots)
`-- END

Error / edge branches:
  * Invalid page param ('0','abc','1.5',huge) -> redirect to /blog (page 1)
  * Empty DB -> totalPages=max(1,0)=1, ArticleList empty state (DataEmptyState pattern in list component)
```

## Execution summary

1. parsePageParam(params.page): digits-only, safe integer >=1, else null -> redirect /:lang/blog (no page)
2. getLang + getFixedT resolve locale; hooddb.getArticlesPage(locale, page, ARTICLES_IN_PAGE=6) — count+rows in one transaction
3. pageError -> throw 500 data (blog has ErrorBoundary export); page > totalPages -> redirect to page 1
4. Loader returns {articles, totalPages, currentPage, metaTags}; components read via useLoaderData
5. ArticleList: navigation loading state -> 6 SkeletonCards; else ArticleCards (image, title, localized date/views via getViews-style formatting in card, summary)
6. Summaries: getArticleSummary(parsedDoc) joins first 3 non-empty paragraph texts, fallback flatten-all-text slice 200
7. BlogPagination: getPaginationRange(current,total) builds [1, ..., cur-1, cur, cur+1, ..., total] with single-gap fill (i-l===2 -> insert l+1 instead of dots)

Error / edge branches:

- Invalid page param ('0','abc','1.5',huge) -> redirect to /blog (page 1)
- Empty DB -> totalPages=max(1,0)=1, ArticleList empty state (DataEmptyState pattern in list component)

## Mermaid chart

```mermaid
flowchart TD
    S0["parsePageParam(params.page): digits-only, safe integer >=1, else null ->..."]
    S1["getLang + getFixedT resolve locale; hooddb.getArticlesPage(locale, page,..."]
    S2["pageError -> throw 500 data (blog has ErrorBoundary export); page > tota..."]
    S3["Loader returns {articles, totalPages, currentPage, metaTags}; components..."]
    S4["ArticleList: navigation loading state -> 6 SkeletonCards; else ArticleCa..."]
    S5["Summaries: getArticleSummary(parsedDoc) joins first 3 non-empty paragrap..."]
    S6["BlogPagination: getPaginationRange(current,total) builds [1, ..., cur-1,..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Invalid page param ('0','abc','1.5',huge) -> redirect to /blog (page 1)"]
    S6 -. edge .-> B1["Empty DB -> totalPages=max(1,0)=1, ArticleList empty state (DataEmptySta..."]
```

Rendered image: [`graphs/blog-listing.png`](graphs/blog-listing.png) (regenerate with `mmdc -i graphs/blog-listing.mmd -o graphs/blog-listing.png`).

## Extraneous elements, observations & potentially missing steps

- Pagination component (blog) and careers Pagination component are separate implementations with different range logic — duplication noted.
- getPaginationRange has no tests for total=0 edge? current>=1 guarded by loader totalPages>=1; direct callers must uphold invariant.
- parsePageParam shared with careers loader (assigned here).

## Tooling evidence

code2flow: getPaginationRange, getArticleSummary (also used by article loader) nodes.
