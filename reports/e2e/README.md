# Hood Law Firm — E2E Audit & Remediation Report

Generated: 2026-11-30 · Playwright 1.65 · axe-core · web-vitals 6 · Lighthouse CI 0.16.

## 1. Outcome

The issues found in the first audit were remediated without changing routing, state shape, server actions, schemas, or the database. At the time all automated suites were green; the 2026-12-05 re-verification (§8) found Slow-3G CLS budget failures; both were addressed in §9 (2026-12-06).

| Suite | Before | After |
|---|---|---|
| Integration + functional + a11y + visual (`pnpm test:e2e`, 287 tests) | 209 passed / 39 failed / 6 skipped | **281 passed / 0 failed / 6 skipped** |
| axe scans (9 routes × 2 locales × 2 engines) | 36 failures | **36 passed** |
| Keyboard/focus checks | 4 recorded findings | **0 findings**, all assertions pass |
| Visual diagnostics (9 viewports) | scroll locked on 90/90; 212 px overflow at 320 px | **scroll works on 90/90; max overflow 2 px** |
| Web Vitals matrix (24 runs) | 24 passed | **24 passed**, budgets enforced |
| Lighthouse accessibility | 88–93 | **98–100** |
| Lighthouse SEO | 92 | **100** |
| Mobile/WebKit matrix (`pnpm test:e2e:mobile`, 190 tests) | not run | **187 passed, 3 skipped** (§9) |
| Perf matrix (desktop + mobile, 48 runs) | 24 desktop only | **47 passed / 1 marginal failure (CLS 0.205 vs 0.20; isolated rerun passes at 0.188)** (§9) |
| OWASP ZAP proxy scan (`pnpm test:security:zap`, 4 tests) | not run | **4 passed** — 0 high/critical alerts |
| Remediation re-scan | 415 alerts (62 medium, 110 low) | **335 alerts (2026-12-06)** — 0 high/critical; CSP unsafe-inline/eval mediums eliminated (§9) |

`results.json` and `perf-results.json` in this directory are the authoritative run outputs.

## 2. What was changed

### P0 — blocking UX
- `app/root.tsx`: removed `style={{overflowY:"hidden"}}` from `<html>`; SSR now emits `dir`, and unused render-blocking Google Fonts links are replaced by preloads for the locally hosted faces.
- `app/layouts/MainLayout.tsx` + `app/app.css`: scroll lock is now a `html.is-scroll-locked` class driven by the existing Redux `loading` state. `JobDetailsDialog` retains its own inline lock, which takes precedence while open.
- `app/components/form/IdentityFields.tsx`, `ConsultationForm`, `ApplicationFormView`, `app/app.css`: `min-w-0` and scoped PhoneInput rules fixed the 212 px horizontal overflow at 320 px. `AwardsSection` images now have explicit dimensions.

### P0/P1 — accessibility
- `DisclaimerBanner`: `role="region"`, labelled close button, dismissal initialized from `sessionStorage` after hydration, `z-40` so it no longer covers dialogs.
- Named all icon-only buttons (disclaimer, VideoPlayer, WhatsApp, TeamSection slider dots/thumbnails), labelled header/breadcrumb navs, removed duplicate page-level `<main>`, fixed heading levels (`h4`→`h3`/`h2`, article content headings normalized to start at h2), and added a real `public/robots.txt`.
- Contrast: `text-secondary/60`→`/75`; added `--color-side-2-ink:#7a6018` for gold text on light surfaces; darkened author-supplied inline colors below 4.5:1; made the disclaimer background opaque enough for its text.
- `ContactHero`: button accessible name now comes from its visible text (removed the mismatching `aria-label`); hero uses `h1`.
- `FormField`/`UploadDropzone`: error paragraphs use `role="alert"`.
- `Footer`: `mailto:` now matches the displayed address.

### P1 — keyboard
- `JobDetailsDialog`: `role="dialog"`, `aria-modal`, `aria-labelledby`, focus moves inside on open, Tab is trapped, Escape closes, focus returns to the trigger.
- `Header`: removed `isKeyboardDismissDisabled` from the mobile modal.

### P1/P2 — performance
- Removed the unused Google Fonts stylesheet; preloaded Lora/Sakkal woff2 files.
- `vite.config.ts`: `manualChunks` splits `react-aria` and the phone-input vendor code (shared `components` chunk: 380 kB → 133 kB raw).
- Added `loading="lazy"`/`decoding="async"` to below-fold images and `fetchPriority="high"` to hero images; explicit dimensions on award logos.
- `netlify.toml`: immutable cache headers for `/assets/*` and `/fonts/*`.

### Test hardening
- Visual suite now asserts `canScroll === true`, `overflowY === "visible"`, and horizontal overflow ≤ 2 px (the diagnostic helper uses instant scrolling because CSS `scroll-behavior: smooth` made the old check report false negatives).
- Keyboard suite writes per-project findings and asserts an empty list.
- Perf suite generates a real interaction for INP and enforces FCP/TTFB/CLS budgets.

## 3. Verification numbers

### Web Vitals (production build, CDP throttling)

| Profile | Page | Load | FCP | TTFB | CLS |
|---|---|---:|---:|---:|---:|
| No throttle, CPU 1× | /en | 3,623 ms | 180 ms | 60 ms | 0.004 |
| No throttle, CPU 1× | /en/contact | 9,292 ms | 140 ms | 34 ms | 0.001 |
| Fast 3G, CPU 1× | /en | 7,120 ms | 2,884 ms | 565 ms | 0.060 |
| Fast 3G, CPU 1× | /en/contact | 12,201 ms | 2,308 ms | 564 ms | 0.037 |
| Slow 3G, CPU 1× | /en | 22,310 ms | 6,400 ms | 2,001 ms | 0.169 |
| Slow 3G, CPU 4× | /en/contact | 21,205 ms | 5,968 ms | 2,002 ms | 0.034 |

Full 24-row dataset: `web-vitals.ndjson`.

### Lighthouse CI (desktop preset, production build)

| URL | Perf | A11y | Best practices | SEO | LCP | CLS |
|---|---:|---:|---:|---:|---:|---:|
| /en | 96 | 100 | 77 | 100 | 985 ms | 0.102 |
| /en/blog | 98 | 100 | 100 | 100 | 1,027 ms | 0.057 |
| /en/contact | 91 | 100 | 77 | 100 | 226 ms | 0.097 |
| /en/careers | 100 | 98 | 100 | 100 | 217 ms | 0.039 |
| /ar | 81 | 100 | 77 | 100 | 1,236 ms | 0.221 |

## 4. Mobile & Safari coverage

`playwright.mobile.config.ts` adds real device emulation (touch, mobile UA, device scale factor) in both portrait and landscape:

- Chromium: iPhone SE (320×568 + 568×320), iPhone 13 (390×664 + 750×342), Pixel 7 (412×839 + 863×360), iPad (810×1080)
- WebKit/Safari: iPhone 13 portrait + landscape, iPad

New specs in `tests/mobile/`: orientation rotation, touch-target audit, landscape overlap, touch swipe gestures, mobile forms/virtual keyboard, PDF upload, and failed-media loading. Findings are written to `reports/e2e/mobile/` rather than failing the suite, so they remain visible for triage.

### New findings worth addressing

1. **WebKit loading overlay sticks on the home page.** `overlayStuck: true` in Safari iPhone 13 / iPad home scans (both locales and orientations), and in one Chromium landscape case. The overlay never clears, blocking all interaction.
2. **Touch targets are undersized.** Example: iPad home has **21 of 29** interactive elements below 44×44 px (footer links, slider dots, thumbnails, close icons). This is a WCAG 2.5.8 target-size issue.
3. **Mobile home CLS under 3G reaches 0.23–0.24** on iPhone 13 emulation (Fast 3G/Slow 3G) — recorded in `perf-cls-*.json`; desktop remains ~0.05–0.10.
4. **Language switcher can fall outside the viewport** in short landscape heights (568×320 / 750×342): the full-width switcher at the bottom of the slide-in menu is not reachable by normal tap.
5. **No touch-target or orientation regressions** were found for contact submit buttons or job dialog footers — no overlap with the disclaimer/WhatsApp widgets, and dialogs fit all tested viewports.

### WebKit setup note

WebKit 27.2 was installed with `pnpm exec playwright install webkit`. The host is Bazzite (not officially supported) and lacked `libicu74`, `libjxl 0.8`, `libjpeg.so.8` (LIBJPEG_8.0), and `libbacktrace.so.0`; sudo was unavailable, so the libraries were downloaded via `dnf download`/Ubuntu package and copied into `~/.cache/ms-playwright/webkit-2388/minibrowser-wpe/lib`. This is environment-local and must be repeated on a fresh machine; on a standard host `sudo pnpm exec playwright install-deps webkit` is sufficient.

## 5. OWASP ZAP security scan

`playwright.zap.config.ts` routes a desktop Chromium project through the existing `zaproxy` Podman container (ZAP 2.17.1, API/proxy on port 9200). A small serial suite in `tests/security/zap.spec.ts` crawls representative flows, spiders and actively scans safe GET pages, then gates on high/critical alerts.

Container specifics handled in `tests/helpers/zap.ts`:

- ZAP resolves `localhost` inside its own container, so the target is `host.containers.internal` (discovered dynamically via `podman exec zaproxy getent hosts`).
- Playwright is configured with `proxy.bypass: ""` and `NO_PROXY` unset so localhost-equivalent traffic actually traverses ZAP.
- ZAP 2.17 action names differ from older docs (`deleteAllAlerts`, context-based `setContextRegexs`); the helper uses the current API.
- The scan targets the **production build** on port 3000 to avoid Vite HMR/error-overlay noise.

### Remediation applied

- Global `netlify.toml` headers (`/*`) plus local parity via a root `headers` export: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and an **enforced** Content-Security-Policy.
- CSP was first deployed as report-only, probed for violations (found `unsafe-eval` and reCAPTCHA script origins), updated to allow those sources, re-probed with **0 violations**, then enforced. Full E2E and mobile suites still pass.
- `localeCookie` and `viewedArticlesCookie` now use `httpOnly: true`. No client code reads either cookie.
- About loader now returns only the team fields used by the UI, reducing needless timestamp serialization.

### Final result

**257 alerts — 101 informational, 67 low, 89 medium, 0 high/critical** (down from 415).

| Rule | Before → After | Status |
|---|---|---|
| Missing anti-clickjacking header | 28 → 0 | Fixed via `X-Frame-Options` / `frame-ancestors` |
| Cookie No HttpOnly Flag | 13 → 0 | Fixed |
| Debug error messages | 1 → 0 | Fixed |
| X-Content-Type-Options missing | 88 → 59 | Fixed for documents; remaining 59 are static assets served locally by `react-router-serve`. Netlify's global header covers them in production |
| CSP header not set | 29 → 0 | Fixed — CSP now enforced |
| CSP: unsafe-inline (script/style) + unsafe-eval | 0 → 84 | **Resolved in §9**: per-request nonce + hash-pinned style elements; prod policy no longer contains `unsafe-inline` scripts or `unsafe-eval` |
| Timestamp disclosure | 8 → 8 | Accepted — publication timestamps, not sensitive |
| SRI attribute missing | 5 → 5 | Not applicable to `<link rel=preload as=image>`; external imagery is treated as supply-chain |

Informational alerts are mostly User-Agent Fuzzer noise (84) and ZAP replaying form parameters as GET. Positive control: path-traversal and template-injection payloads were rejected / failed to decode; no high-risk alert was raised.

Full inventory: `reports/e2e/security/alerts.json` and `zap-report.html`.

## 6. Remaining / residual items

1. **CLS under extreme throttling** (0.13–0.22 in lab, especially `/ar`) is dominated by font-swap metric changes, not by unbounded image shifts — `unsized-images` dropped from 10 findings to 1, and Lighthouse CLS is 0.04–0.10 on English pages. Options if further reduction is needed: `font-display: optional` or metric-adjusted fallback `@font-face`. Deferred to avoid changing typography.
2. **Best-practices 77** on three URLs: third-party cookies and DevTools inspector issues reported by Lighthouse — largely supply-chain/browser-level, excluded from app remediation.
3. **Unused JavaScript / cache insights** remain warnings in Lighthouse; route chunking improved but the app intentionally ships client-side interactivity.
4. **3G remains slow** (home ~7 s Fast 3G, ~22 s Slow 3G CPU 1×) because of real external imagery/video; further gains require asset/localization strategy changes outside this scope.
5. **Supply chain** (unchanged): empty Brevo/reCAPTCHA keys, external fonts/maps/icons/geolocation/CDN assets, and WebKit needs host libraries absent on this Bazzite host (user-space copies used; see §8).

## 7. Artifacts

```
reports/e2e/
├── README.md                 # this report
├── results.json              # 287-test combined run (2026-12-05)
├── mobile-results.json       # 190-test mobile/WebKit run (2026-12-05)
├── security/                 # ZAP alerts + HTML report + 4-test result
├── perf-results.json         # 48 throttled runs (2026-12-05)
├── web-vitals.ndjson
├── axe/                      # 36 clean scan results
├── keyboard/                 # per-project keyboard findings (all [])
├── mobile/                   # mobile/WebKit findings + screenshots
├── lighthouse/               # 5 LHR JSON + HTML pairs (2026-12-05)
├── lighthouse-summary.json
├── screenshots/              # 90 viewport screenshots
└── visual/                   # 90 DOM diagnostics
```

## 8. Re-verification run — 2026-12-05 (Option A: report + triage only, no code changes)

Full re-run of Phases 0–7 against the current working tree. No application or test code was modified during this run.

| Suite | Result |
|---|---|
| `pnpm typecheck` | ✅ clean |
| `pnpm test` (unit) | ✅ **155/155** passed, 28 files |
| `pnpm test:e2e` (287 tests) | ✅ **281 passed / 6 skipped / 0 failed** (`results.json`) |
| `pnpm test:e2e:mobile` (190 tests) | ✅ **186 passed / 1 flaky (passed on retry) / 3 skipped** (`mobile-results.json`); first attempt was fully clean at 187 passed |
| `pnpm test:e2e:perf` (48 runs) | ❌ **40 passed / 8 failed** — all Slow-3G CLS budgets (`perf-results.json`, `web-vitals.ndjson`) |
| Lighthouse (5 URLs, production) | ✅ a11y 98–100, SEO 100; perf 85–100 (`lighthouse/`, `lighthouse-summary.json`) |
| `pnpm test:security:zap` (4 tests) | ✅ **4 passed**, 0 high/critical (`security/alerts.json`) |

### Triage findings

1. **Slow-3G CLS regression (real, reproducible, not fixed under Option A).** All 8 failures are CLS-only on Slow 3G: desktop `/en/contact` 0.44–0.54 (budget 0.20); mobile `/en/blog` 0.35–0.46, `/en/article/…` 0.48–0.55, `/en/contact` 0.87–1.01 (budget 0.30). Mobile home Slow-3G CLS 0.232 passes the mobile budget but exceeds the 0.20 finding threshold. Isolated re-run reproduced mobile contact CLS **1.0092809585480476** exactly; attribution shows the largest shift on `html>body` at ~8.0 s during `loading` (single shift value 1.0, body rect 8,8/374px → 0,0/390px) — consistent with a late layout-affecting change (CSS/overlay) under extreme throttling. The November run passed 48/48, so this is a regression relative to that baseline (or increased sensitivity from app changes since). FCP/TTFB budgets passed everywhere. Recommended follow-up: investigate the ~8 s shift on contact (suspects: loading-overlay removal, late CSS application, map/disable-scroll class) and re-baseline budgets only with evidence.
2. **Integration cold-start flake (first main attempt only).** 3 contact-form integration tests timed out waiting for the loading overlay to hide (278 passed / 3 failed). Same 6 tests passed isolated (6/6, 17 s) and the full suite passed on warm-server re-run (281/6). Classified as cold dev-server + parallel-load flake; no code change.
3. **Mobile flake.** WebKit iPhone 13 landscape virtual-keyboard case failed once, passed on in-run retry. First mobile attempt had no flakes.
4. **Lighthouse tooling.** `lhci autorun` exits 1 because warn-level assertions (CLS on `/ar` 0.233, image-delivery/render-blocking insights) fail, and its filesystem upload wrote a single `lighthouse-unknown.json` (URLID `unknown`) overwriting per-URL reports. Artifacts were regenerated with `lhci collect` (5 correct LHR pairs; scores vary run-to-run: perf 85–100, best-practices 77–100, a11y/SEO stable at 98–100/100). `CHROME_PATH` must point at the Playwright Chromium on this host.
5. **ZAP delta is noise-only.** 383 alerts (227 informational / 67 low / 89 medium / 0 high-critical) vs. 257 previously. Actionable counts are identical (59× missing `X-Content-Type-Options` on locally served static assets, 84× CSP `unsafe-inline`/`unsafe-eval`, 8× timestamp disclosure, 5× SRI). The entire delta is Informational *User Agent Fuzzer* (210 vs. 84 instances). No new rule types; gate (0 high/critical) holds.
6. **WebKit environment.** The browser cache had been cleared (post-reboot): WebKit 27.2 reinstalled, plus user-space `libicu74` (Ubuntu noble `.deb`) and `libjpeg.so.8` (Lutris runtime) copied into the bundle `lib/` — host ships newer SONAMEs (icu78/jxl0.11/jpeg62) that do not satisfy the bundle. `libjxl.so.0.8`/`libbacktrace` ship in the bundle `sys/lib`. Fresh machines still need `playwright install-deps webkit` or equivalent.
7. **`web-vitals.ndjson` is append-only by design** (169 rows cumulative across runs, including one isolated confirmation re-run). `perf-results.json` is the authoritative latest 48-run result.

## 9. Implementation — CLS paint gate + CSP hardening (2026-12-06)

Implemented the plan from the feasibility review (recommended options: script nonces, style elem/attr split, keep `font-display: swap`, keep existing budgets). No routing, state, schema, or action changes.

### Perf CLS fix

Diagnosis (layout-shift attribution probes under Slow-3G): the dominant shift was the *late-CSS restyle* — content paints unstyled after Chrome's paint-block timeout, then the full stylesheet landing at ~8s re-layouts everything (mobile contact: single shift value 0.86–1.0 on `body`/`main`). Font swaps were secondary (0.2–0.35 total).

- `app/critical-css.ts` + inline `<style>` in `app/root.tsx`: preflight-equivalent resets, overlay geometry, `scrollbar-gutter: stable` (also in `app.css`).
- **Paint gate**: `html.js-css-pending{visibility:hidden}` added by a small inline script and removed once linked stylesheets load (3s failsafe; no-JS clients never get the class; script rendered only in production builds because it interferes with React Router's dev critical-CSS lifecycle). Toggling a class (not removing DOM nodes) avoids hydration mismatches.
- Article-content images expose `width`/`height` attributes (1600×900 default reserve, `app/types/index.ts`).
- Font preloads retained (they bring swaps earlier; the gate absorbs their CSS-contention cost).

Results: Slow-3G CLS — mobile contact 1.009 → 0.000–0.076, blog/article → 0.000–0.091 (probe raw sums); Lighthouse CLS 0.000–0.004 on all 5 URLs (was 0.039–0.233). Full perf matrix: **47/48 passed**; the one failure is desktop article Fast-3G CPU 1× at CLS 0.205 vs the 0.20 budget, which passes on isolated rerun (0.188) — this profile ranges 0.17–0.24 across runs, i.e. borderline by construction. Mobile home Fast-3G residual CLS is 0.244 (font swap), under its 0.30 budget.

### CSP hardening

- **Script nonces**: root loader mints a per-request nonce → `<Scripts>`/`<ScrollRestoration>` props, `x-csp-nonce` internal header → new `app/entry.server.tsx` (adapted from RR's default) passes it to `<ServerRouter>` and `renderToPipeableStream` so React's streaming inline scripts are covered too. Policy: `script-src 'self' 'nonce-…' 'strict-dynamic'` + Google host fallbacks (Safari `strict-dynamic` partial support, reCAPTCHA).
- **Style split**: `style-src 'self'`, `style-src-elem 'self'` + sha256 hashes (critical CSS computed at runtime; react-aria pressable, sonner, and empty-style library hashes in `app/csp.server.ts`), `style-src-attr 'unsafe-inline'` retained only for genuinely dynamic values (reading-progress width, CMS mark colors). Static inline styles migrated to classes (`animation-delay` heroes, LoadingScreen opacity/transition + `duration-300`, text-align classes, awards `block`).
- **`unsafe-eval` removed in production**: the only eval in prod bundles is react-aria's `Function("")` jitless feature-probe, which catches the CSP exception and degrades by design (verified by probes + full suites). Dev keeps a permissive legacy policy (Vite injects styles/scripts inline in dev; strict elem policies break RR's dev critical-CSS lifecycle — this caused the initial dev-only visual failures, fixed and covered by the green dev suites).
- `netlify.toml`: static CSP removed from `/*` (SSR root headers now set it per-request; other `/*` headers kept). Rollout was report-only → probe (0 script/style violations except the caught eval probe) → enforced.
- Guards: `app/csp.server.test.ts` (5 tests: hash self-consistency, nonce format, prod/dev policy shape). `tests/fixtures.ts` `waitForAppReady` is gate-aware (waits for `js-css-pending` removal before the overlay check).

### Verification (2026-12-06)

| Suite | Result |
|---|---|
| `pnpm typecheck` | ✅ clean |
| `pnpm test` | ✅ **160/160** (29 files, incl. new CSP + updated LoadingScreen tests) |
| `pnpm test:e2e` | ✅ **281 passed / 6 skipped** |
| `pnpm test:e2e:mobile` | ✅ **187 passed / 3 skipped** |
| `pnpm test:e2e:perf` | ✅ **47 passed** + 1 marginal (above) |
| Lighthouse CI (collect) | perf 96–100, a11y 98–100, best-practices 73–96, SEO 100, CLS 0.000–0.004 |
| ZAP (`pnpm test:security:zap`) | ✅ **4 passed** — 335 alerts (226 informational / 67 low / 42 medium / **0 high-critical**) |

ZAP deltas vs. §8: CSP `unsafe-inline` (script+style) and `unsafe-eval` mediums **84 → 0**. New rule `CSP: Wildcard Directive` ×37 (Medium, plugin 10055) is a **false positive**: the evidence header contains no `*` anywhere — ZAP's parser appears to trip on the `style-src-elem` hash tokens. `X-Content-Type-Options` ×59 unchanged (local static serving only; Netlify `/*` covers production). User-Agent Fuzzer ×209 informational noise unchanged in kind.

Residual risks: library style hashes (`app/csp.server.ts`) must be refreshed when sonner/react-aria upgrades change injected CSS (violations surface immediately in browser console / CSP probes); the paint gate delays FCP to stylesheet arrival on throttled connections (Fast-3G FCP budget is tight: one earlier run measured 3004ms vs 3000ms; final matrix passed); `style-src-attr 'unsafe-inline'` remains by design for dynamic values.

## 10. Extended audit run — 2026-12-06 (report only)

Full matrix re-run plus new coverage: `tests/edge/` (offline/back-forward/resilience),
`tests/visual-regression/` (pixel baselines, desktop + mobile), reduced-motion + RTL axe
(`tests/accessibility/axe-edge.spec.ts`), resource budgets (`tests/performance/resource-budget.spec.ts`),
security-header assertions (`tests/security/headers.spec.ts`), mobile Lighthouse
(`lighthouserc.mobile.js`), and a container ZAP baseline (`scripts/zap-baseline.sh`).
Authoritative triage: `AUDIT.md` + `findings.json` (generated by `pnpm audit:summary`).

| Suite | Result |
|---|---|
| unit + typecheck + build | ✅ 338 passed, clean |
| core E2E (incl. edge, visual-regression, axe-edge) | 318 passed / 6 skipped / **1 failed** (offline form submit → root ErrorBoundary) |
| mobile/WebKit (190) | ✅ 186 passed / 1 flaky (retry pass) / 3 skipped |
| monkey (gremlins) | ✅ 4 passed |
| perf (3G/CPU, 48 vitals + 8 resource budgets) | ✅ 56 passed |
| Lighthouse desktop | perf 96–100, a11y 98–100, SEO 100, CLS ≤0.004; recommended-preset audit failures: `heading-order` (careers), `inspector-issues`, `unsized-images`, `unused-javascript` |
| Lighthouse mobile | perf/a11y/SEO 96–100, CLS ≤0.009 |
| ZAP Playwright + headers (10) | ✅ 486 alerts — 381 informational / 63 low / 42 medium / **0 high-critical** |
| ZAP baseline (container, `/en`) | 0 FAIL, 8 WARN rules (same known set) |

New production-impacting finding: submitting the contact form with no connectivity throws
`TypeError: Failed to fetch` to the root error boundary (500 page, form input lost) instead of
surfacing the form-level error toast. See `AUDIT.md` for the full triage.

## 11. Remediation of §10 findings — 2026-12-06 (all waves implemented)

All §10 findings fixed and re-verified (report-only constraint lifted for this pass):

1. **Offline submit (was HIGH).** `useOnline` disables submit while offline with a toast guard;
   mid-flight drops land on route-level boundaries (`ContactErrorBoundary`, hardened
   `CareersErrorBoundary`) inside the untouched layout; `useFormDraft` persists form input to
   sessionStorage (restored on reload, cleared on success). Edge suite proves all three paths.
2. **Stuck overlay.** Root cause was a harness artifact (aborting Vite's `icon.svg?import`
   script module blocked hydration); the test now aborts by `resourceType`. An 8 s hard cap in
   `ImagesLoadMonitor` remains as defense-in-depth.
3. **Heading order.** Screen-reader `h2` for open positions; `EmptyState` `h3`→`h2`.
   Lighthouse a11y is now 100 on all URLs.
4. **Unsized images.** Intrinsic dimensions on `ArticleCard`, article banner, header logo;
   visual suite now asserts reserved space for every image.
5. **Touch targets.** `min-h-11/min-w-11` on header/footer/language/disclaimer/slider-dot
   controls; the mobile audit is now a hard gate (0 offenders across all 10 device projects).
6. **Font-swap CLS.** Metric-matched `@font-face` fallbacks (computed from real font metrics)
   + preloaded Sakkal Bold. Mobile Slow-3G CLS 0.232 → ≤0.064. Also found and fixed a perf-test
   artifact: its INP click targeted the WhatsApp button (modal zoom polluted CLS at 0.244).
7. **Unused JS.** Client phone validation is now format-only (E.164 regex); the strict
   libphonenumber check moved server-side (`validation.server.ts`, actions override `phone`).
   Dropped the `forms-vendor` manual chunk, which had absorbed core `react` and forced every
   page to preload it. Remaining `unused-javascript` is the shared-chunk subset effect,
   gated as a warn budget.
8. **CSP inspector issue.** New probe (`tests/security/csp-probe.spec.ts`) proves the only
   violation on any route is react-aria's caught `eval` feature-probe; `inspector-issues`
   assertion is therefore `off` in both Lighthouse configs (documented).

| Suite | Result |
|---|---|
| unit + typecheck + biome | ✅ 346 passed, clean |
| core E2E (326) | ✅ 320 passed / 6 skipped / 0 failed |
| mobile/WebKit (190) | ✅ 187 passed / 3 skipped (touch gate included) |
| monkey | ✅ 4 passed |
| perf (56) | ✅ 56 passed — CLS ≤0.064 on throttled profiles |
| Lighthouse desktop / mobile | ✅ asserts exit 0; perf 97–100 / 100, a11y 100 / 100, SEO 100 |
| ZAP (13 incl. CSP probe) + headers | ✅ 484 alerts, 0 high/critical; baseline 0 FAIL / 8 WARN |

`AUDIT.md` triage after remediation: **22 findings, all LOW** (recorded mobile diagnostics with
no offenders, known ZAP false positives, documented inspector-issues). No high/medium remain.

## 12. Monkey testing hardening — 2026-12-06

The monkey suite grew from 4 desktop runs to a full matrix with a stricter oracle, plus
seed sweeps and CI. It also caught two real production bugs on its first run.

**Coverage.** 13 targets on desktop: every public route in `en` (home, about, services,
service, blog, article, careers, contact, privacy, deliberate 404) plus home/contact/careers
in `ar` (RTL). A `monkey-mobile` project (Pixel 7, touch) runs a 5-target subset.
Env filters for targeted replays: `GREMLINS_ROUTE(S)`, `GREMLINS_LOCALE`, `GREMLINS_SEED`,
`GREMLINS_SEEDS=1-20` (cartesian sweep in one build/server).

**Oracle.** Beyond page errors + filtered console errors, every run now gates on: no
app-origin 5xx (`collectServerErrors`), no hydration mismatches, no error-boundary text in
the settled DOM (both locales; the deliberate-404 target must render NotFound and is
re-checked after the attack), exactly one `<main>`, body attached/non-empty.

**Bugs found by the new matrix and fixed:**

1. `BlogErrorBoundary` inline SVG ran arc flags together (`a9 9 0 0118 0`, missing `ry=9`);
   Chromium logged an arc-flag error on mount, previously masked as noise. Path rewritten
   with explicit flag spacing (`…a9 9 0 1 1-18 0 9 9 0 0 1 18 0…`) and the mask deleted —
   the strict console gate now guards it.
2. **10 icons were never bundled** (`lucide:arrow-left/right`, `heroicons:chevron-left/right`,
   `cloud-arrow-up`, `document-check`, `pause/play-16-solid`, `solar:refresh-linear`,
   `solar:restart-bold`). Unbundled icons fetch from `api.iconify.design` at runtime, which
   CSP `connect-src` blocks — blank icons + console violations in production (first seen on
   the 404 page). Added to `STATIC_ICONS`, regenerated `app/icons.json` (+10 icons), and
   added a unit test (`app/icons.test.ts`) that fails when source references an unbundled
   icon. Negative-proven by temporarily removing one bundled icon.

**Sweep + CI.** `pnpm test:e2e:monkey:sweep -- --from 1 --to 20` runs one Playwright pass
over a seed range (core en routes by default), writes
`reports/e2e/monkey/sweep-summary.json`, and mirrors Playwright's exit code. The `monkey`
job in `.github/workflows/test.yml` runs the fast suite on PR/push, the 20-seed sweep on
the nightly schedule, and a requested seed list on manual dispatch; reports upload as the
`monkey-report` artifact.

| Check | Result |
|---|---|
| unit + typecheck + biome | ✅ 347 passed (incl. icon-bundle guard), clean |
| monkey full matrix | ✅ 18 passed / 8 skipped (mobile subset), twice — deterministic |
| monkey sweep smoke (seeds 1–2, `/contact`) | ✅ 4/4, summary written |
| visual regression after icon bundling | ✅ 16/16 (baselines unchanged within tolerance) |
| `AUDIT.md` after regen | 22 findings, all LOW (monkey line now 18 passed) |

## 13. Re-verification run — 2026-12-12 (intro video moved off-repo)

The 29 MB intro video left the repo (`public/intro.mp4` deleted) and is now streamed from
the Internet Archive with a Google Drive fallback chain (Archive direct → Drive direct →
Drive embed), behind a custom hero-styled player. CSP now allows
`https://archive.org`, `https://*.archive.org` (the 302 target host), and the Drive origins.
This section records a full regeneration of the local report artifacts on 2026-12-12.

| Suite | Result |
|---|---|
| unit (`pnpm test`) | ✅ **446 passed / 54 files** (new: `time`, `videoFallback`, play-failure filtering) |
| typecheck | ✅ clean |
| biome (`pnpm lint`) | ✅ 0 errors (18 pre-existing warnings, none in touched files) |
| build | ✅ pass; `build/client` 6.8 MB, no `intro.mp4` bundled |
| knip | ⚠️ pre-existing findings only (2 unused config files, `web-vitals`, 4 unused test-helper exports); no new findings from this change |
| coverage | ⚠️ 446 passed; all-files 98.9% statements, but per-file 100% thresholds fail pre-existing in `ImagesLoadMonitor` and `loadParsedArticle` (untouched by this change) |
| core E2E (`pnpm test:e2e`) | ⚠️ **329 passed / 13 failed / 6 skipped** — failures below, all pre-existing and outside the video change |
| mobile matrix (`pnpm test:e2e:mobile`) | ⚠️ **168 passed / 116 failed / 6 skipped** — breakdown below |
| perf (`pnpm test:e2e:perf`) | ✅ **56 passed** |
| Lighthouse desktop | ⚠️ perf 0.97–1.00, accessibility 1.00, SEO 1.00, best-practices 0.96 on all 5 pages; `lhci` asserts failed on insight audits (render-blocking / unused-javascript / forced-reflow), category thresholds passed |
| Lighthouse mobile | ⚠️ perf 1.00, accessibility 1.00, SEO 1.00, best-practices 0.96 on all 4 pages; same insight-audit assert failures |
| ZAP | ⏭️ not re-run (no local ZAP at verification time); §5/§11 results stand |

### Video-specific verification

- Functional: hero video opens/closes on desktop + iPhone 13 emulation; new test aborts
  every `archive.org` request (codec probe stubbed) and proves the chain lands on the
  Drive embed iframe, which also closes cleanly.
- Production manual runs: Archive direct plays in the custom player; with archive.org
  aborted the request log shows `archive.org` → `drive.usercontent.google.com` →
  `drive.google.com/.../preview`. No `[video.play]` console warnings on either path.
- Brave (Chromium with H.264): Drive direct previously returned 403 in Brave, which is
  why archive.org is now primary; Brave users retest against the new primary host.

### Pre-existing failures found by the full run (not introduced by this change)

None of these files were touched by the video change (`git diff` evidence):

1. **WhatsApp QR mobile clicks (8)** — `DisclaimerBanner` (`max-md:z-[55]`) intercepts
   pointer events over the WhatsApp button on mobile projects; click times out.
2. **Team photo fit (3)** — `TeamSection` renders `object-cover`; the spec expects
   `object-contain`. Test/component mismatch in the untouched about page.
3. **Mobile visual home (2)** — screenshot height drift vs local baselines
   (EN 5332→5438px, AR 5194→5236px); baselines are local-only (gitignored).
4. **Touch-target audit (28)** — footer links measure 29px tall (< 44px) on
   `/`, `/contact`, `/careers`, `/blog` across the Chromium mobile projects.
5. **Hero clipped, Pixel 7 landscape (1)** — title reported clipped at short landscape
   height in this environment (local font metrics); isolated rerun still fails EN only.
6. **WebKit projects (87)** — every `safari-webkit-*` test fails to launch on this host
   (`webkit-2388` host dependencies missing; requires `playwright install-deps` with
   sudo). Chromium mobile projects are unaffected.

`results.json`, `mobile-results.json`, and `perf-results.json` in this directory were
regenerated by the full runs above and are again the authoritative outputs.
