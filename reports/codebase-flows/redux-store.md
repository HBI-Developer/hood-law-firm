# Redux Store

> Flow id: `redux-store` · Diagram: [`graphs/redux-store.png`](graphs/redux-store.png) · Mermaid source: [`graphs/redux-store.mmd`](graphs/redux-store.mmd)

## Entry point

- app/store/index.ts makeStore() (called in root Layout via useState)

## Associated files

- `app/store/index.ts`
- `app/store/slices/language.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `makeStore` | `app/store/index.ts` |
| `store` | `app/store/index.ts` |

## Execution flow diagram

```text
ENTRY: app/store/index.ts makeStore() (called in root Layout via useState)
+-- makeStore(): configureStore({reducer:{language, loading}}) — fresh instance per Layout mount (per request on SSR, per app mount on client) so visitors never share state
+-- language slice: {locale} initial 'en'; setLanguage replaces locale (dispatched by LanguageManager + LanguageSwitcher)
+-- loading slice reducers (owned by loading-navigation flow): isLoading (generation++, pending=false), isLoaded (loading=false,pending=false), markPendingNavigation (loading=true,pending=true,generation++), clearPendingNavigation
+-- Selectors: useSelector(state.language.locale) in Header/Footer/article/legal; useSelector(state.loading.*) in MainLayout/ImagesLoadMonitor
`- RootState type derived from the module-level `store` singleton's getState
`-- END

Error / edge branches:
  * Two makeStore() instances (SSR request vs hydration) are distinct — Layout useState initializer guarantees one per mount
```

## Execution summary

1. makeStore(): configureStore({reducer:{language, loading}}) — fresh instance per Layout mount (per request on SSR, per app mount on client) so visitors never share state
2. language slice: {locale} initial 'en'; setLanguage replaces locale (dispatched by LanguageManager + LanguageSwitcher)
3. loading slice reducers (owned by loading-navigation flow): isLoading (generation++, pending=false), isLoaded (loading=false,pending=false), markPendingNavigation (loading=true,pending=true,generation++), clearPendingNavigation
4. Selectors: useSelector(state.language.locale) in Header/Footer/article/legal; useSelector(state.loading.*) in MainLayout/ImagesLoadMonitor
5. RootState type derived from the module-level `store` singleton's getState

Error / edge branches:

- Two makeStore() instances (SSR request vs hydration) are distinct — Layout useState initializer guarantees one per mount

## Mermaid chart

```mermaid
flowchart TD
    S0["makeStore(): configureStore({reducer:{language, loading}}) — fresh insta..."]
    S1["language slice: {locale} initial 'en'; setLanguage replaces locale (disp..."]
    S2["loading slice reducers (owned by loading-navigation flow): isLoading (ge..."]
    S3["Selectors: useSelector(state.language.locale) in Header/Footer/article/l..."]
    S4["RootState type derived from the module-level `store` singleton's getStat..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["Two makeStore() instances (SSR request vs hydration) are distinct — Layo..."]
```

Rendered image: [`graphs/redux-store.png`](graphs/redux-store.png) (regenerate with `mmdc -i graphs/redux-store.mmd -o graphs/redux-store.png`).

## Extraneous elements, observations & potentially missing steps

- EXTRENOUS: module-level `export const store = makeStore()` singleton is never imported as a value anywhere (grep-verified); it exists only to type RootState and instantiates a dead store at import time. Derive RootState from makeStore instead: type RootState = ReturnType<ReturnType<typeof makeStore>['getState']>.
- No middleware/persistence/serializable-check tuning — default RTK behavior.
- language slice lives here; loading slice file is assigned to loading-navigation (reducers listed there).

## Tooling evidence

code2flow: makeStore->configureStore edge; cgc shows store/index as hub via RootState type imports (10 files).
