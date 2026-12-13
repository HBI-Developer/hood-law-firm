# E2E / Perf / Security Audit — `hood-law-firm-old`

Generated: 2026-12-09 · Tooling reused from `hood-law-firm`: Playwright 1.65.1 · axe-core via `@axe-core/playwright` 4.14.1 · Lighthouse CI 0.16.1 · gremlins.js 2.2.0 · OWASP ZAP (container) · Vitest 5.1.2

## Environment

- Host: Linux, not officially supported by Playwright. Chromium fallback build for ubuntu24.04 was used.
- Node 24.18.0 · pnpm 12.4.2.
- Production build served on `:3000` with `pnpm exec react-router-serve build/server/server-build.js` because the committed `pnpm start` points to a non-existent `build/server/index.js`.
- WebKit was **not** run (host library caveat documented by the target project). Mobile results are Chromium device emulation (iPhone 13, Pixel 7, iPad gen 7).
- The DB used is a copy of the shipped SQLite file; no writes were made to the baseline repository.

## Suites

| Suite | Command | Result | Evidence |
|---|---|---|---|
| Functional smoke (10 routes × 4 projects) | Playwright `matrix.spec.ts` | **36 passed / 4 failed** (duplicate `<main>` on `/en/blog` in all projects) | `functional/`, `results.json` |
| axe accessibility (10 routes × 4 projects) | `@axe-core/playwright` | **0 / 40 scans clean** — 344 violation nodes | `axe/` |
| Visual/responsive (9 viewports × 2 locales × 4 projects) | Playwright diagnostics | **72 / 72 rows cannot scroll** | `visual/`, `screenshots/` |
| Dialog semantics probe | Playwright | No `role="dialog"` found after probing the careers buttons | `edge/` |
| Monkey fuzz (4 routes, 10 s each) | gremlins.js | **4 / 4 passed** the oracle | `monkey/`, `monkey-results.json` |
| Lighthouse desktop (5 URLs) | Lighthouse CI | perf 75–94 · a11y 80–92 · BP 77–100 · SEO 92 | `lighthouse/`, `perf-results.json` |
| Lighthouse mobile (5 URLs) | Lighthouse CI | perf 77–97 · a11y 80–92 · BP 77–100 · SEO 92 · LCP 1.8–5.0 s | `lighthouse-mobile/` |
| ZAP baseline (`/en`) | `zap-baseline.py` in `zaproxy/zap-stable` | 0 FAIL · 13 WARN rules · 58 alert instances | `security/zap-baseline.{json,html}` |
| ZAP full scan | ZAP Automation Framework (spider + active scan, 12-min cap) | 38 instances / 11 rules · **0 high/critical** · no injection findings | `security/zap-full.{json,html}`, `security/zap-full-run.txt` |
| Unit characterization | Vitest (harness added in the copy) | **13 passed** · 93.1% statements on 5 characterized modules | `../test.txt` |

## Not run / gaps

- Keyboard/focus suite, visual-regression pixel baselines, and web-vitals NDJSON were not ported; the baseline has no such harness. Lighthouse and axe cover the equivalent signal at a coarser level.
- WebKit/Safari real-engine testing.
- Form submissions were deliberately not exercised against live Brevo/reCAPTCHA (no `.env` in the baseline copy; no mail should be sent from an audit).

## Reproduce

```bash
# In a disposable copy of the baseline
pnpm install --frozen-lockfile
pnpm build
pnpm exec react-router-serve build/server/server-build.js &   # :3000
pnpm exec playwright test --config playwright.audit.config.ts
CHROME_PATH=<playwright-chromium> pnpm exec lhci collect --config=lighthouserc.audit-desktop.js
docker run --rm --network host -v $PWD/out:/zap/wrk:z \
  docker.io/zaproxy/zap-stable zap-baseline.py -t http://localhost:3000/en -J baseline.json -r baseline.html
```

Configs and specs used: `playwright.audit.config.ts`, `audit-tests/matrix.spec.ts`, `audit-tests/monkey.spec.ts`, `lighthouserc.audit-desktop.js`, `lighthouserc.audit-mobile.js`, `vitest.audit.config.ts` (kept in the disposable audit copy, not in the baseline).
