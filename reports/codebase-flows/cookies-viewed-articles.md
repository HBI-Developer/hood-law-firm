# Cookies: Locale & Viewed Articles

> Flow id: `cookies-viewed-articles` · Diagram: [`graphs/cookies-viewed-articles.png`](graphs/cookies-viewed-articles.png) · Mermaid source: [`graphs/cookies-viewed-articles.mmd`](graphs/cookies-viewed-articles.mmd)

## Entry point

- app/cookies.server.ts — localeCookie, viewedArticlesCookie, legacyViewedArticlesCookie (module load)
- app/routes/article loader (view counting)

## Associated files

- `app/cookies.server.ts`
- `app/utils/viewedArticles.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `localeCookie` | `app/cookies.server.ts` |
| `viewedArticlesCookie` | `app/cookies.server.ts` |
| `viewedArticlesTrackingEnabled` | `app/cookies.server.ts` |
| `legacyViewedArticlesCookie` | `app/cookies.server.ts` |
| `MAX_VIEWED_ARTICLES` | `app/utils/viewedArticles.ts` |
| `normalizeViewedArticles` | `app/utils/viewedArticles.ts` |
| `addViewedArticle` | `app/utils/viewedArticles.ts` |

## Execution flow diagram

```text
ENTRY: app/cookies.server.ts — localeCookie, viewedArticlesCookie, legacyViewedArticlesCookie (module load)
  also: app/routes/article loader (view counting)
+-- localeCookie: httpOnly, SameSite=lax, Secure in production, 1y maxAge, path=/
+-- viewedArticlesCookie: signed with VIEWED_COOKIE_SECRET when set; production without secret -> secrets=[] (isSigned=false, tracking disabled with console.error)
+-- Dev fallback secret 'hood-law-dev-viewed-articles' keeps local behavior
+-- Article loader: parse signed cookie, normalizeViewedArticles (zod string[] guard, cap 50); fall back to legacy unsigned cookie parse once
+-- If slug not in list and rate limit allows and dbWritable: incrementArticleViews, addViewedArticle (dedupe + cap), re-serialize signed cookie as Set-Cookie
`- Cookie maxAge 24h bounds tracking memory/convergence window
`-- END

Error / edge branches:
  * Tracking disabled (unsigned in prod) -> viewedArticlesTrackingEnabled=false, loader skips counting entirely
  * Non-array cookie payload -> normalize returns [] (treat as first view)
```

## Execution summary

1. localeCookie: httpOnly, SameSite=lax, Secure in production, 1y maxAge, path=/
2. viewedArticlesCookie: signed with VIEWED_COOKIE_SECRET when set; production without secret -> secrets=[] (isSigned=false, tracking disabled with console.error)
3. Dev fallback secret 'hood-law-dev-viewed-articles' keeps local behavior
4. Article loader: parse signed cookie, normalizeViewedArticles (zod string[] guard, cap 50); fall back to legacy unsigned cookie parse once
5. If slug not in list and rate limit allows and dbWritable: incrementArticleViews, addViewedArticle (dedupe + cap), re-serialize signed cookie as Set-Cookie
6. Cookie maxAge 24h bounds tracking memory/convergence window

Error / edge branches:

- Tracking disabled (unsigned in prod) -> viewedArticlesTrackingEnabled=false, loader skips counting entirely
- Non-array cookie payload -> normalize returns [] (treat as first view)

## Mermaid chart

```mermaid
flowchart TD
    S0["localeCookie: httpOnly, SameSite=lax, Secure in production, 1y maxAge, p..."]
    S1["viewedArticlesCookie: signed with VIEWED_COOKIE_SECRET when set; product..."]
    S2["Dev fallback secret 'hood-law-dev-viewed-articles' keeps local behavior"]
    S3["Article loader: parse signed cookie, normalizeViewedArticles (zod string..."]
    S4["If slug not in list and rate limit allows and dbWritable: incrementArtic..."]
    S5["Cookie maxAge 24h bounds tracking memory/convergence window"]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> END(["done"])
    S5 -. edge .-> B0["Tracking disabled (unsigned in prod) -> viewedArticlesTrackingEnabled=fa..."]
    S5 -. edge .-> B1["Non-array cookie payload -> normalize returns [] (treat as first view)"]
```

Rendered image: [`graphs/cookies-viewed-articles.png`](graphs/cookies-viewed-articles.png) (regenerate with `mmdc -i graphs/cookies-viewed-articles.mmd -o graphs/cookies-viewed-articles.png`).

## Extraneous elements, observations & potentially missing steps

- legacyViewedArticlesCookie shares the same name 'viewed_articles' — one-time migration path; after first signed write the legacy parse no longer matters.
- Production misconfiguration (missing VIEWED_COOKIE_SECRET) silently disables view counting rather than failing the page — deliberate availability-over-accuracy tradeoff, but easy to miss in logs.
- MAX_VIEWED_ARTICLES=50 cap: heavy readers' oldest slugs fall off and can be re-counted after eviction.

## Tooling evidence

code2flow: normalizeViewedArticles/addViewedArticle edges from article loader.
