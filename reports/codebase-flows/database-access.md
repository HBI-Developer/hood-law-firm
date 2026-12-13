# Database Access (SQLite/Drizzle)

> Flow id: `database-access` · Diagram: [`graphs/database-access.png`](graphs/database-access.png) · Mermaid source: [`graphs/database-access.mmd`](graphs/database-access.mmd)

## Entry point

- app/constants.server.ts — hooddb singleton (new SQLite()) imported by loaders/actions
- app/databases/config.server.ts — module-load DB open

## Associated files

- `app/classes/SQLite.server.ts`
- `app/classes/type.ts`
- `app/constants.server.ts`
- `app/databases/config.server.ts`
- `app/databases/migrationVersion.server.ts`
- `app/databases/schema.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `SQLite` | `app/classes/SQLite.server.ts` |
| `SQLite.cachedList` | `app/classes/SQLite.server.ts` |
| `SQLite.getStats` | `app/classes/SQLite.server.ts` |
| `SQLite.getAwards` | `app/classes/SQLite.server.ts` |
| `SQLite.getTestimonials` | `app/classes/SQLite.server.ts` |
| `SQLite.getTeams` | `app/classes/SQLite.server.ts` |
| `SQLite.getServices` | `app/classes/SQLite.server.ts` |
| `SQLite.getService` | `app/classes/SQLite.server.ts` |
| `SQLite.getCareersCount` | `app/classes/SQLite.server.ts` |
| `SQLite.getCareers` | `app/classes/SQLite.server.ts` |
| `SQLite.getCareersPage` | `app/classes/SQLite.server.ts` |
| `SQLite.getArticleCount` | `app/classes/SQLite.server.ts` |
| `SQLite.getArticles` | `app/classes/SQLite.server.ts` |
| `SQLite.getArticlesPage` | `app/classes/SQLite.server.ts` |
| `SQLite.getArticle` | `app/classes/SQLite.server.ts` |
| `SQLite.getPrevArticle` | `app/classes/SQLite.server.ts` |
| `SQLite.getNextArticle` | `app/classes/SQLite.server.ts` |
| `SQLite.incrementArticleViews` | `app/classes/SQLite.server.ts` |
| `SQLite.getLegal` | `app/classes/SQLite.server.ts` |
| `isBusyError (internal)` | `app/classes/SQLite.server.ts` |
| `findAdjacentArticle (internal)` | `app/classes/SQLite.server.ts` |
| `getPaged (internal)` | `app/classes/SQLite.server.ts` |
| `resolveLang (internal)` | `app/classes/SQLite.server.ts` |
| `delay (internal)` | `app/classes/SQLite.server.ts` |
| `hooddb` | `app/constants.server.ts` |
| `db` | `app/databases/config.server.ts` |
| `openDatabase (internal)` | `app/databases/config.server.ts` |
| `EXPECTED_DATABASE_VERSION` | `app/databases/migrationVersion.server.ts` |
| `articles` | `app/databases/schema.ts` |
| `awards` | `app/databases/schema.ts` |
| `legal` | `app/databases/schema.ts` |
| `careers` | `app/databases/schema.ts` |
| `stats` | `app/databases/schema.ts` |
| `services` | `app/databases/schema.ts` |
| `team` | `app/databases/schema.ts` |
| `testimonials` | `app/databases/schema.ts` |
| `articlesRelations` | `app/databases/schema.ts` |

## Execution flow diagram

```text
ENTRY: app/constants.server.ts — hooddb singleton (new SQLite()) imported by loaders/actions
  also: app/databases/config.server.ts — module-load DB open
+-- Module load: openDatabase(DATABASE_PATH ?? app/databases/hoodbinadel) tries writable open (WAL, busy_timeout 5s, FK on)
+-- Unwritable path -> warn + readonly reopen (dbWritable=false); DATABASE_READONLY=true forces readonly from the start
+-- user_version pragma must equal EXPECTED_DATABASE_VERSION (1) or module throws 'Run pnpm db:migrate'
+-- drizzle(sqlite, {schema}) exposes db; schema.ts defines 8 tables + articlesRelations (authorDetails)
+-- Cached lists (stats/awards/testimonials/teams/services): cache hit returns structuredClone; miss loads, clones into cache, returns copy
+-- Uncached paths: getService/getArticle (slug+lang, article joins author), getLegal (slug, default '404')
+-- Paged paths: getArticlesPage/getCareersPage use getPaged() — count+page inside ONE transaction
+-- Adjacent articles: findAdjacentArticle orders by (createdAt,id) total order with same-timestamp id tiebreak
+-- incrementArticleViews: atomic SQL views=views+1 ... RETURNING; SQLITE_BUSY retried up to 3 attempts with 25ms*attempt backoff; readonly DB returns [null,false]
`- Every method returns [value, errorFlag] tuple; loaders decide 500 vs empty-state UI
`-- END

Error / edge branches:
  * DB error in cachedList loader -> error=true, returns [] (UI shows DataErrorState/DataEmptyState, not a thrown 500, on home/about/services)
  * Busy beyond retries -> [null,true], article page keeps stored count
  * Version mismatch -> server fails to start (fail-fast by design)
```

## Execution summary

1. Module load: openDatabase(DATABASE_PATH ?? app/databases/hoodbinadel) tries writable open (WAL, busy_timeout 5s, FK on)
2. Unwritable path -> warn + readonly reopen (dbWritable=false); DATABASE_READONLY=true forces readonly from the start
3. user_version pragma must equal EXPECTED_DATABASE_VERSION (1) or module throws 'Run pnpm db:migrate'
4. drizzle(sqlite, {schema}) exposes db; schema.ts defines 8 tables + articlesRelations (authorDetails)
5. Cached lists (stats/awards/testimonials/teams/services): cache hit returns structuredClone; miss loads, clones into cache, returns copy
6. Uncached paths: getService/getArticle (slug+lang, article joins author), getLegal (slug, default '404')
7. Paged paths: getArticlesPage/getCareersPage use getPaged() — count+page inside ONE transaction
8. Adjacent articles: findAdjacentArticle orders by (createdAt,id) total order with same-timestamp id tiebreak
9. incrementArticleViews: atomic SQL views=views+1 ... RETURNING; SQLITE_BUSY retried up to 3 attempts with 25ms*attempt backoff; readonly DB returns [null,false]
10. Every method returns [value, errorFlag] tuple; loaders decide 500 vs empty-state UI

Error / edge branches:

- DB error in cachedList loader -> error=true, returns [] (UI shows DataErrorState/DataEmptyState, not a thrown 500, on home/about/services)
- Busy beyond retries -> [null,true], article page keeps stored count
- Version mismatch -> server fails to start (fail-fast by design)

## Mermaid chart

```mermaid
flowchart TD
    S0["Module load: openDatabase(DATABASE_PATH ?? app/databases/hoodbinadel) tr..."]
    S1["Unwritable path -> warn + readonly reopen (dbWritable=false); DATABASE_R..."]
    S2["user_version pragma must equal EXPECTED_DATABASE_VERSION (1) or module t..."]
    S3["drizzle(sqlite, {schema}) exposes db; schema.ts defines 8 tables + artic..."]
    S4["Cached lists (stats/awards/testimonials/teams/services): cache hit retur..."]
    S5["Uncached paths: getService/getArticle (slug+lang, article joins author),..."]
    S6["Paged paths: getArticlesPage/getCareersPage use getPaged() — count+page ..."]
    S7["Adjacent articles: findAdjacentArticle orders by (createdAt,id) total or..."]
    S8["incrementArticleViews: atomic SQL views=views+1 ... RETURNING; SQLITE_BU..."]
    S9["Every method returns [value, errorFlag] tuple; loaders decide 500 vs emp..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> S8
    S8 --> S9
    S9 --> END(["done"])
    S9 -. edge .-> B0["DB error in cachedList loader -> error=true, returns [] (UI shows DataEr..."]
    S9 -. edge .-> B1["Busy beyond retries -> [null,true], article page keeps stored count"]
    S9 -. edge .-> B2["Version mismatch -> server fails to start (fail-fast by design)"]
```

Rendered image: [`graphs/database-access.png`](graphs/database-access.png) (regenerate with `mmdc -i graphs/database-access.mmd -o graphs/database-access.png`).

## Extraneous elements, observations & potentially missing steps

- UNUSED IN PRODUCTION (verified by grep; tests only): SQLite.getArticles, SQLite.getCareers (offset variants superseded by *Page transactional variants), SQLite.getCareersCount, SQLite.getArticleCount, and interface declarations in classes/type.ts HoodDatabase. Consider deleting or marking @deprecated.
- scripts/migrate.ts (pnpm db:migrate) is out of app/ scope but is the missing step referenced by the version-mismatch error — the flow depends on an external manual step before first deploy.
- hoodbinadel-shm/-wal sidecar files sit next to the DB in app/databases/ — WAL artifacts in the source tree; ensure .gitignore/deployment excludes stale -wal copies.
- getPaged is synchronous better-sqlite3 inside the async method; long transactions would block the event loop (fine at this scale).

## Tooling evidence

cgc report lists SQLite methods as god-node class; code2flow edges hooddb.getArticlesPage etc. from loaders; depcruise: classes/SQLite.server is a hub module.
