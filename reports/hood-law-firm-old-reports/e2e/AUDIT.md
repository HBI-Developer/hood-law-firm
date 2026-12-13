# Runtime Findings — `hood-law-firm-old`

Date: 2026-12-09 · Source: Playwright matrix, axe, Lighthouse CI, ZAP baseline, gremlins.js (see `README.md` for method).

Severity follows the audit rubric. Every finding cites the stored evidence.

## Production-impacting findings

### [HIGH] RT-01 · The document cannot scroll at any viewport
- Evidence: `visual/*.json` — 72/72 rows (`9 viewports × 2 locales × 4 projects`) report `canScroll: false` with `overflowStyle: "hidden"` and a document height of 3,700–5,500 px.
- Cause: inline `style={{ overflowY: "hidden" }}` on `<html>` (`app/root.tsx`).
- Impact: users cannot reach below-the-fold content with normal scrolling. This alone makes the site unusable on long pages.
- Fix: remove the inline lock; use a class driven by the loading state (target pattern).

### [HIGH] RT-02 · Critical accessibility violations on every page
- Evidence: `axe/` — 40 scans, **0 clean**, 344 nodes, 9 rule types.

| Rule | Impact | Scans | Nodes | Typical fix |
|---|---|---:|---:|---|
| `button-name` | critical | 40 | 80 | Name icon-only buttons |
| `color-contrast` | serious | 36 | 124 | Darken low-contrast text |
| `region` | moderate | 40 | 40 | Landmarks for all content |
| `heading-order` | moderate | 32 | 40 | Correct heading levels |
| `label` | critical | 8 | 40 | Associate labels with inputs |
| `select-name` | critical | 8 | 8 | Name selects |
| `landmark-main-is-top-level` | moderate | 4 | 4 | Do not nest `main` |
| `landmark-no-duplicate-main` | moderate | 4 | 4 | One `main` per page |
| `landmark-unique` | moderate | 4 | 4 | Unique landmarks |

### [HIGH] RT-03 · Duplicate `<main>` on the blog route
- Evidence: functional smoke failure on `/en/blog` in all 4 projects (`mainCount: 2`), plus `landmark-no-duplicate-main`.
- Impact: invalid landmark structure; screen-reader and SEO confusion.
- Fix: remove the page-level `<main>` inside the layout's `main`.

### [MEDIUM] RT-04 · Job dialog has no dialog semantics
- Evidence: `edge/` probe found no `role="dialog"` after clicking careers controls; static review shows no `aria-modal`, focus trap, or Escape handler in `app/routes/careers/components/JobDetailsDialog/index.tsx`.
- Impact: keyboard and screen-reader users cannot perceive or escape the modal reliably.
- Fix: proper dialog semantics + focus management (target pattern).

### [MEDIUM] RT-05 · Weak Lighthouse baseline, especially Arabic CLS
- Evidence: `perf-results.json`.
- Desktop: perf **75–94**, a11y **80–92**, best-practices **77–100**, SEO **92**; CLS **0.094–0.157**, and **0.480 on `/ar`**.
- Mobile: perf **77–97**, a11y **80–92**, LCP **1,795–5,027 ms**.
- Target reference after fixes: desktop perf 96–100, a11y 100, SEO 100, CLS ≤ 0.004.
- Main suspects: remote Google Fonts, no image dimensions/lazy loading, no vendor chunking, layout shift from late CSS.

### [MEDIUM] RT-06 · Missing security headers at runtime
- Evidence: `security/zap-baseline.json`, `security/zap-full.json`; `curl -I http://localhost:3000/en` returns only `Set-Cookie`, `Date`, `Connection`, `Keep-Alive`.
- ZAP baseline WARN rules (58 instances): CSP header not set ×5 · Missing anti-clickjacking ×5 · Cookie No HttpOnly ×5 · X-Content-Type-Options ×5 · Permissions-Policy ×5 · SRI ×5 · COEP/COOP/CORP · timestamp disclosure · cacheability · modern web app.
- ZAP full scan (active + passive, 12-minute cap): **38 alert instances / 11 rule types, 0 high or critical**. Medium: CSP not set ×5, anti-clickjacking ×5, SRI ×5. Low: X-Content-Type-Options ×5, Cookie No HttpOnly ×4, timestamp ×4. Informational: session management ×4, user-agent fuzzer ×3, sensitive URL ×1, modern web app ×1, potential XSS attribute ×1. The active scan produced **no injection findings**.
- Impact: header-dependent browser protections are absent; no exploitable active-scan issue was found.
- Fix: add global headers + enforced nonce CSP.

### [MEDIUM] RT-07 · Soft 404
- Evidence: `edge/soft-404.json` — `/en/definitely-not-a-route` returns **HTTP 200**.
- Impact: search engines index error pages; monitoring cannot detect broken links.
- Fix: throw a 404 response from the catch-all route.

## Diagnostics with no offenders

- **Monkey fuzz:** 4/4 routes passed the oracle (no page errors, no console errors, one `<main>`, no error-boundary text) after filtering gremlins' own FPS log noise. Evidence: `monkey-results.json`.

## Not measured

- Real WebKit/Safari engine (host limitation).
- Keyboard/focus suite and pixel visual-regression baselines (not ported).
- Web-vitals INP under CPU throttling (Lighthouse TBT used as proxy).
- Full ZAP active scan (only the passive baseline was run).
