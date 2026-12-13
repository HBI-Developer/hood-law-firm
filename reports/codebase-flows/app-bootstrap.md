# App Bootstrap & SSR Entry

> Flow id: `app-bootstrap` · Diagram: [`graphs/app-bootstrap.png`](graphs/app-bootstrap.png) · Mermaid source: [`graphs/app-bootstrap.mmd`](graphs/app-bootstrap.mmd)

## Entry point

- app/entry.server.tsx — handleRequest (framework entry)
- app/root.tsx — loader + Layout + App
- app/routes.ts — route table (framework)

## Associated files

- `app/assets/logos.ts`
- `app/components/Footer/index.tsx`
- `app/components/Header/index.tsx`
- `app/components/index.ts`
- `app/entry.server.tsx`
- `app/global.d.ts`
- `app/icons.ts`
- `app/layouts/MainLayout.tsx`
- `app/root.tsx`
- `app/routes.ts`
- `app/types/index.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `LOGO_BY_LANGUAGE` | `app/assets/logos.ts` |
| `Footer` | `app/components/Footer/index.tsx` |
| `Header` | `app/components/Header/index.tsx` |
| `streamTimeout` | `app/entry.server.tsx` |
| `handleRequest` | `app/entry.server.tsx` |
| `MainLayout` | `app/layouts/MainLayout.tsx` |
| `links` | `app/root.tsx` |
| `headers` | `app/root.tsx` |
| `loader` | `app/root.tsx` |
| `Layout` | `app/root.tsx` |
| `App` | `app/root.tsx` |
| `ErrorBoundary` | `app/root.tsx` |

## Execution flow diagram

```text
ENTRY: app/entry.server.tsx — handleRequest (framework entry)
  also: app/root.tsx — loader + Layout + App
  also: app/routes.ts — route table (framework)
+-- HTTP request reaches handleRequest in entry.server.tsx (HEAD short-circuit returns empty Response)
+-- Root loader runs first: getLang resolves locale, CSP nonce+style hash created, locale cookie re-serialized if changed
+-- Layout builds a fresh i18n instance (createI18nInstance) and a fresh Redux store (makeStore)
+-- LanguageManager wraps the tree: syncs Redux, i18next, localStorage, <html lang/dir>; redirects bare '/' to /<lang>
+-- app/icons.ts side-effect registers bundled icon collections (no api.iconify.design calls)
+-- MainLayout renders ImagesLoadMonitor > Header, Outlet, Footer, WhatsAppWidget, DisclaimerBanner, LoadingScreen
+-- renderToPipeableStream streams the shell (onShellReady) or waits for all ready (bots/SPA); 6s timeout aborts hung renders
`- 404 from route '*' uses routes/not-found; uncaught errors bubble to root ErrorBoundary
`-- END

Error / edge branches:
  * HEAD request -> empty body, headers only
  * Bot user-agent or SPA mode -> onAllReady instead of onShellReady
  * SSR stream exceeds streamTimeout+1000ms -> abort; pre-shell rejects, post-shell truncates
  * render error after shell sent -> responseStatusCode forced to 500, error logged
```

## Execution summary

1. HTTP request reaches handleRequest in entry.server.tsx (HEAD short-circuit returns empty Response)
2. Root loader runs first: getLang resolves locale, CSP nonce+style hash created, locale cookie re-serialized if changed
3. Layout builds a fresh i18n instance (createI18nInstance) and a fresh Redux store (makeStore)
4. LanguageManager wraps the tree: syncs Redux, i18next, localStorage, <html lang/dir>; redirects bare '/' to /<lang>
5. app/icons.ts side-effect registers bundled icon collections (no api.iconify.design calls)
6. MainLayout renders ImagesLoadMonitor > Header, Outlet, Footer, WhatsAppWidget, DisclaimerBanner, LoadingScreen
7. renderToPipeableStream streams the shell (onShellReady) or waits for all ready (bots/SPA); 6s timeout aborts hung renders
8. 404 from route '*' uses routes/not-found; uncaught errors bubble to root ErrorBoundary

Error / edge branches:

- HEAD request -> empty body, headers only
- Bot user-agent or SPA mode -> onAllReady instead of onShellReady
- SSR stream exceeds streamTimeout+1000ms -> abort; pre-shell rejects, post-shell truncates
- render error after shell sent -> responseStatusCode forced to 500, error logged

## Mermaid chart

```mermaid
flowchart TD
    S0["HTTP request reaches handleRequest in entry.server.tsx (HEAD short-circu..."]
    S1["Root loader runs first: getLang resolves locale, CSP nonce+style hash cr..."]
    S2["Layout builds a fresh i18n instance (createI18nInstance) and a fresh Red..."]
    S3["LanguageManager wraps the tree: syncs Redux, i18next, localStorage, <htm..."]
    S4["app/icons.ts side-effect registers bundled icon collections (no api.icon..."]
    S5["MainLayout renders ImagesLoadMonitor > Header, Outlet, Footer, WhatsAppW..."]
    S6["renderToPipeableStream streams the shell (onShellReady) or waits for all..."]
    S7["404 from route '*' uses routes/not-found; uncaught errors bubble to root..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> END(["done"])
    S7 -. edge .-> B0["HEAD request -> empty body, headers only"]
    S7 -. edge .-> B1["Bot user-agent or SPA mode -> onAllReady instead of onShellReady"]
    S7 -. edge .-> B2["SSR stream exceeds streamTimeout+1000ms -> abort; pre-shell rejects, pos..."]
    S7 -. edge .-> B3["render error after shell sent -> responseStatusCode forced to 500, error..."]
```

Rendered image: [`graphs/app-bootstrap.png`](graphs/app-bootstrap.png) (regenerate with `mmdc -i graphs/app-bootstrap.mmd -o graphs/app-bootstrap.png`).

## Extraneous elements, observations & potentially missing steps

- app/root.tsx exports `links`, `headers`, `loader`, `Layout`, `App`, `ErrorBoundary` — this one file participates in bootstrap, language-resolution, csp-security-headers, critical-css and error-handling flows; treat root.tsx as a shared hub, not a single flow.
- ErrorBoundary (root) handles 404 by rendering NotFound directly and shows stack traces only in DEV.
- streamTimeout (5s) + 1s grace in entry.server is a magic-number pair; no shared constant.
- Possible missing step: no explicit React Router `handleError` export, so loader/action throws rely on default logging + boundaries.

## Tooling evidence

cgc diagram (file level) shows entry.server/root as top hubs; code2flow graph contains handleRequest -> renderToPipeableStream edge.
