# CGC Report

_Generated: 2026-12-09 16:20 UTC_

_Scoped to repository: `hood-law-firm/app`_


## God Nodes — Highest Fan-In
_These nodes are called from many places. High fan-in increases risk: a change here affects every caller._

| Kind | Name | File | In-degree |
| --- | --- | --- | --- |
| Function | from | classes/SQLite.mock.test.ts | 14 |
| Function | resolveLang | classes/SQLite.server.ts | 13 |
| Function | getFixedT | i18n/server.ts | 11 |
| Function | pageMetaTags | utils/meta.ts | 8 |
| Function | reset | services/rateLimit.server.ts | 7 |
| Function | ignorePromise | utils/promises.ts | 6 |
| Function | close | databases/config.server.test.ts | 6 |
| Function | consume | services/rateLimit.server.ts | 6 |
| Function | cachedList | classes/SQLite.server.ts | 5 |
| Function | sendEmailDetailed | services/submission.server.ts | 4 |
| Function | getServices | classes/SQLite.server.ts | 4 |
| Function | verifyRecaptchaDetailed | services/submission.server.ts | 4 |
| Function | getService | classes/SQLite.server.ts | 4 |
| Function | where | classes/SQLite.mock.test.ts | 4 |
| Function | useOnline | hooks/useOnline.ts | 4 |


## Most Complex Functions
_Cyclomatic complexity > 10 is a refactoring candidate._

| Function | File | Cyclomatic Complexity |
| --- | --- | --- |
| ArticleContent | ArticleContent/index.tsx | 55 |
| ApplicationFormView | ApplicationFormView/index.tsx | 35 |
| Pagination | Pagination/index.tsx | 35 |
| useImagesTracker | hooks/useImagesTracker.ts | 31 |
| JobDetailsDialog | JobDetailsDialog/index.tsx | 31 |
| AwardsSection | AwardsSection/index.tsx | 29 |
| renderNode | ArticleContent/index.tsx | 23 |
| brevoFailureReason | services/submission.server.ts | 23 |
| TeamSection | TeamSection/index.tsx | 21 |
| AboutHero | AboutHero/index.tsx | 21 |
| getPaginationRange | functions/getPaginationRange.ts | 21 |
| readableInlineColor | ArticleContent/index.tsx | 20 |
| ImagesLoadMonitor | ImagesLoadMonitor/index.tsx | 19 |
| verifyRecaptchaDetailed | services/submission.server.ts | 19 |
| fetchWithTimeout | services/http.server.ts | 18 |


## Cross-Module Connections
_Calls that cross package boundaries — review for unexpected coupling._

| Caller | Caller File | Callee | Callee File | Confidence |
| --- | --- | --- | --- | --- |
| Header | Header/index.tsx | close | databases/config.server.test.ts | EXTRACTED |
| toggleLanguage | LanguageSwitcher/index.tsx | close | databases/config.server.test.ts | AMBIGUOUS |
| toggleLanguage | LanguageSwitcher/index.tsx | changeLanguageSequenced | i18n/language.ts | EXTRACTED |
| toggleLanguage | LanguageSwitcher/index.tsx | ignorePromise | utils/promises.ts | EXTRACTED |
| LanguageManager | LanugageManager/index.tsx | changeLanguageSequenced | i18n/language.ts | EXTRACTED |
| LanguageManager | LanugageManager/index.tsx | ignorePromise | utils/promises.ts | EXTRACTED |
| WhatsAppWidget | WhatsAppWidget/index.tsx | close | databases/config.server.test.ts | EXTRACTED |
| constants.server.test.ts | app/constants.server.test.ts | getArticles | classes/SQLite.server.ts | INFERRED |
| constants.server.test.ts | app/constants.server.test.ts | getStats | classes/SQLite.server.ts | INFERRED |
| Layout | app/root.tsx | createI18nInstance | i18n/index.ts | EXTRACTED |
| loader | app/root.tsx | getLang | i18n/server.ts | EXTRACTED |
| TeamSection | TeamSection/index.tsx | useEmblaAutoplayReset | hooks/useEmblaAutoplayReset.ts | EXTRACTED |
| TeamSection | TeamSection/index.tsx | useEmblaWheel | hooks/useEmblaWheel.ts | EXTRACTED |
| loader | about/index.tsx | getTeams | classes/SQLite.server.ts | AMBIGUOUS |
| loader | about/index.tsx | getFixedT | i18n/server.ts | EXTRACTED |
| loader | about/index.tsx | pageMetaTags | utils/meta.ts | EXTRACTED |
| ArticleHeader | ArticleHeader/index.tsx | formatDate | article/index.tsx | EXTRACTED |
| loadParsedArticle | functions/loadParsedArticle.ts | parseArticleContent | utils/parseArticleContent.ts | AMBIGUOUS |
| loader | article/index.tsx | incrementArticleViews | classes/SQLite.server.ts | AMBIGUOUS |
| loader | article/index.tsx | getNextArticle | classes/SQLite.server.ts | AMBIGUOUS |


## Potential Dead Code
_Functions with zero callers (not guaranteed dead — may be entry points or called via reflection)._

| Function | File |
| --- | --- |
| all | classes/SQLite.mock.test.ts |
| orderBy | classes/SQLite.mock.test.ts |
| ArticleContent | ArticleContent/index.tsx |
| DataEmptyState | DataEmptyState/index.tsx |
| DataErrorState | DataErrorState/index.tsx |
| DisclaimerBanner | DisclaimerBanner/index.tsx |
| Footer | Footer/index.tsx |
| SocialIcon | Footer/index.tsx |
| Header | Header/index.tsx |
| ImagesLoadMonitor | ImagesLoadMonitor/index.tsx |
| LanguageSwitcher | LanguageSwitcher/index.tsx |
| toggleLanguage | LanguageSwitcher/index.tsx |
| LanguageManager | LanugageManager/index.tsx |
| LoadingScreen | LoadingScreen/index.tsx |
| NavLink | NavLink/index.tsx |
| handleNavigation | NavLink/index.tsx |
| ReadingProgressBar | ReadingProgressBar/index.tsx |
| RecaptchaManager | RecaptchaManager/index.tsx |
| RouteErrorBoundary | RouteErrorBoundary/index.tsx |
| QrCode | WhatsAppWidget/QrCode.tsx |


## Suggested Cypher Queries
_Copy these into `execute_cypher_query` to explore further._

### Callers of a specific function
```cypher
MATCH (caller)-[:CALLS|HEURISTIC_CALLS]->(fn:Function {name: 'yourFunctionName'})
RETURN caller.name, caller.path LIMIT 20
```

### Class hierarchy for a specific class
```cypher
MATCH path = (c:Class {name: 'YourClass'})-[:INHERITS*]->(parent)
RETURN [n IN nodes(path) | n.name] AS hierarchy
```

### Most-injected Spring beans
```cypher
MATCH ()-[:INJECTS]->(bean:Class)
RETURN bean.name, count(*) AS injection_count
ORDER BY injection_count DESC LIMIT 10
```

### All external library dependencies
```cypher
MATCH (m:MavenModule)-[:USES_LIBRARY]->(lib:ExternalLibrary)
RETURN m.artifact_id, lib.group_id, lib.artifact_id, lib.version
ORDER BY lib.artifact_id
```

### CALLS edges with low confidence (potential mis-resolutions)
```cypher
MATCH (a)-[c:CALLS|HEURISTIC_CALLS]->(b)
WHERE c.confidence_label = 'AMBIGUOUS'
RETURN a.name, b.name, c.resolution_tier, a.path LIMIT 20
```
