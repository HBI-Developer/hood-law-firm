# Codebase Logic Flows — hood-bin-adel-law-firm

Feature-level execution-flow analysis of **all production code in `app/`**
(134 `.ts`/`.tsx` files, 235 exported/internal functions — every file and
export is assigned to exactly one flow below; verified by
`json/generate-reports.py`, which parses exports from source).

Each flow report contains: title, entry point, associated files, function
table, text execution-flow diagram, execution summary (incl. error
branches), Mermaid chart, and extraneous elements / observations /
potentially missing steps.

## Flows (29)

| # | Report | Entry point (short) |
|---|--------|---------------------|
| 1 | [app-bootstrap.md](app-bootstrap.md) | `entry.server.tsx handleRequest`, root `loader`/`Layout` |
| 2 | [language-resolution.md](language-resolution.md) | `i18n/server.ts getLang/getFixedT` |
| 3 | [language-switch.md](language-switch.md) | `LanguageSwitcher.toggleLanguage` |
| 4 | [csp-security-headers.md](csp-security-headers.md) | `root.tsx headers()` + `csp.server.ts` |
| 5 | [critical-css.md](critical-css.md) | `critical-css.ts` injected in root `Layout` |
| 6 | [seo-meta.md](seo-meta.md) | `utils/meta.ts createMeta/pageMetaTags` |
| 7 | [database-access.md](database-access.md) | `constants.server.ts hooddb` (SQLite class) |
| 8 | [cookies-viewed-articles.md](cookies-viewed-articles.md) | `cookies.server.ts` + article loader |
| 9 | [rate-limiting.md](rate-limiting.md) | `services/rateLimit.server.ts RateLimiter.consume` |
| 10 | [http-client.md](http-client.md) | `services/http.server.ts fetchWithTimeout/withTimeout` |
| 11 | [submission-security.md](submission-security.md) | `submission.server.ts verifyRecaptchaDetailed/sendEmailDetailed` |
| 12 | [form-validation.md](form-validation.md) | `utils/validation.ts` fields + `constants.ts` schemas |
| 13 | [home-page.md](home-page.md) | `routes/home/index.tsx loader` |
| 14 | [about-page.md](about-page.md) | `routes/about/index.tsx loader` |
| 15 | [services-page.md](services-page.md) | `routes/services/index.tsx loader` |
| 16 | [service-detail.md](service-detail.md) | `routes/service/index.tsx loader` |
| 17 | [blog-listing.md](blog-listing.md) | `routes/blog/index.tsx loader` |
| 18 | [article-view.md](article-view.md) | `routes/article/index.tsx loader` |
| 19 | [careers-listing.md](careers-listing.md) | `routes/careers/index.tsx loader` |
| 20 | [careers-application-submit.md](careers-application-submit.md) | `ApplicationFormView.onSubmit` → `careers/actions/sendApplication.ts action` |
| 21 | [contact-page.md](contact-page.md) | `routes/contact/index.tsx loader` |
| 22 | [contact-submit.md](contact-submit.md) | `ConsultationForm.onSubmit` → `contact/actions/sendEmail.ts action` |
| 23 | [legal-page.md](legal-page.md) | `routes/legal/index.tsx loader` |
| 24 | [error-handling.md](error-handling.md) | `routes/not-found`, root/route `ErrorBoundary`, `Data*State` |
| 25 | [form-hooks.md](form-hooks.md) | `hooks/useFormDraft`, `useFormSubmitFeedback`, `useSubmitGuard`, `useOnline`, `useGetUserCountry`, `components/form/*` |
| 26 | [loading-navigation.md](loading-navigation.md) | `ImagesLoadMonitor`, `NavLink`, `useImagesTracker`, loading slice |
| 27 | [redux-store.md](redux-store.md) | `store/index.ts makeStore` |
| 28 | [carousel-interactions.md](carousel-interactions.md) | `hooks/useEmblaWheel`, `useEmblaAutoplayReset` |
| 29 | [site-widgets.md](site-widgets.md) | `WhatsAppWidget` (+`QrCode`), `DisclaimerBanner` |

Shared hubs (`app/root.tsx`, `app/constants.ts`, `app/cookies.server.ts`,
`app/utils/parsePageParam.ts`) are assigned to one primary flow and
cross-referenced from the others — see each report.

## Directory layout

```
reports/codebase-flows/
  README.md                  <- this index
  <flow>.md                  <- 29 flow reports
  graphs/
    <flow>.png               <- rendered Mermaid chart per flow (mmdc)
    <flow>.mmd               <- Mermaid source per flow
    cgc-file-graph.png/.mmd  <- whole-codebase file graph (cgc)
    cgc-call-graph.png       <- call graph, 500-edge cap (cgc DOT via dot; see dot/)
    code2flow.png            <- call/variable graph (code2flow DOT via dot; see dot/)
    dependencies.png/.mmd    <- module graph (depcruise; PNG downscaled, DOT is canonical)
    app-bootstrap-flamegraph.html  <- 0x CPU flamegraph (dev server)
  dot/
    cgc-call-graph.dot, code2flow.dot, dependencies.dot
  json/
    CGC_REPORT.md            <- cgc report (god nodes, complexity, connections)
    cgc-index.log, cgc-dead-code.txt, cgc-complexity.txt
    code2flow.json           <- code2flow machine-readable graph (90 nodes, 120 edges)
    dependencies.json        <- depcruise module graph (175 modules)
    knip.json                <- knip repo-wide result (0 unused under app/)
    dead-code.json           <- verified unused list (grep-checked) + tool notes
    production-files.txt     <- the 134 analyzed files
    generate-reports.py      <- report generator (re-runnable)
    transpile-for-code2flow.mjs  <- TS->JS mirror builder for code2flow/depcruise
  profiles/
    dev-server/              <- 0x artifacts: flamegraph html, log, meta.json
```

## Tools used & caveats

| Tool | How it was used | Caveat |
|------|-----------------|--------|
| `cgc` 0.6.15 | `index app` (190 files, 392 functions, 6733 CALLS edges), `report`, `diagram` (file Mermaid + call DOT), `analyze dead-code` | dead-code flags 154 mostly false positives (framework-invoked components); authoritative unused list is grep-verified in `json/dead-code.json` |
| `code2flow` 2.5.1 | Call graph over a TS→JS mirror (esbuild, bundled with vite) because code2flow's Acorn parser cannot parse TS directly; `~/` alias rewritten to relative | Mirror built by `json/transpile-for-code2flow.mjs`; raw TS run yields 0 nodes (skips all files) |
| `depcruise` 18.9.1 | Module graph (JSON/DOT/Mermaid) over the same JS mirror | Global install has no TS transpiler installed next to it (`depcruise --info` shows typescript ✗), so it ran on the transpiled mirror with `--no-config` |
| `0x` 6.0.0 | Profiled the **dev server** (`node node_modules/@react-router/dev/dist/cli/index.js dev --port 5199`) while curling `/en`, `/ar`, about/services/contact/blog/careers + two real article slugs (all 200) | `node_modules/.bin/react-router` is a pnpm shell shim and crashes under 0x; the real CLI entry was used. Dev-mode profile (unminified, Vite transforms included) — indicative, not production timings |
| `mmdc` 12.2.0 | Rendered every `<flow>.mmd` → `graphs/<flow>.png` | depcruise's whole-graph Mermaid exceeds mermaid-cli's 500-edge limit; rendered via DOT/`dot` instead (downscaled PNG; `.dot` canonical) |
| `dot` (graphviz 16.1.2) | `cgc-call-graph.dot`, `code2flow.dot`, `dependencies.dot` → PNG | — |

## Headline findings (details in flow reports)

Verified unused in production (tests only): `verifyRecaptcha()` /
`sendEmail()` boolean wrappers (`submission.server.ts`), offset-variant
DB methods `getArticles`/`getCareers`, `getCareersCount`/`getArticleCount`
(`SQLite.server.ts` + `HoodDatabase` interface), unused `store` singleton
export (`store/index.ts`). See `json/dead-code.json`.

Notable observations: unguarded `JSON.parse` of service columns
(service-detail), two divergent error philosophies (throw vs errorFlag),
sequential independent awaits in home loader, per-process rate limiting,
misspelled `LanugageManager` directory, external QR-image dependency.
