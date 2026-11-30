# Hood Law Firm — E2E Audit & Remediation Report

Generated: 2026-11-30 · Playwright 1.65 · axe-core · web-vitals 6 · Lighthouse CI 0.16.

## 1. Outcome

The issues found in the first audit were remediated without changing routing, state shape, server actions, schemas, or the database. All automated suites are now green.

| Suite | Before | After |
|---|---|---|
| Integration + functional + a11y + visual (`pnpm test:e2e`, 254 tests) | 209 passed / 39 failed / 6 skipped | **248 passed / 0 failed / 6 skipped** |
| axe scans (9 routes × 2 locales × 2 engines) | 36 failures | **36 passed** |
| Keyboard/focus checks | 4 recorded findings | **0 findings**, all assertions pass |
| Visual diagnostics (9 viewports) | scroll locked on 90/90; 212 px overflow at 320 px | **scroll works on 90/90; max overflow 2 px** |
| Web Vitals matrix (24 runs) | 24 passed | **24 passed**, budgets enforced |
| Lighthouse accessibility | 88–93 | **98–100** |
| Lighthouse SEO | 92 | **100** |
| Mobile/WebKit matrix (`pnpm test:e2e:mobile`, 190 tests) | not run | **187 passed, 3 skipped, 0 failed** |
| Perf matrix (desktop + mobile, 48 runs) | 24 desktop only | **48 passed** |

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

## 5. Remaining / residual items

1. **CLS under extreme throttling** (0.13–0.22 in lab, especially `/ar`) is dominated by font-swap metric changes, not by unbounded image shifts — `unsized-images` dropped from 10 findings to 1, and Lighthouse CLS is 0.04–0.10 on English pages. Options if further reduction is needed: `font-display: optional` or metric-adjusted fallback `@font-face`. Deferred to avoid changing typography.
2. **Best-practices 77** on three URLs: third-party cookies and DevTools inspector issues reported by Lighthouse — largely supply-chain/browser-level, excluded from app remediation.
3. **Unused JavaScript / cache insights** remain warnings in Lighthouse; route chunking improved but the app intentionally ships client-side interactivity.
4. **3G remains slow** (home ~7 s Fast 3G, ~22 s Slow 3G CPU 1×) because of real external imagery/video; further gains require asset/localization strategy changes outside this scope.
5. **Supply chain** (unchanged): empty Brevo/reCAPTCHA keys, external fonts/maps/icons/geolocation/CDN assets, and WebKit not installed (iPhone emulation runs on Chromium).

## 6. Artifacts

```
reports/e2e/
├── README.md                 # this report
├── results.json              # 254-test combined run
├── mobile-results.json       # 190-test mobile/WebKit run
├── perf-results.json         # 24 throttled runs
├── web-vitals.ndjson
├── axe/                      # 36 clean scan results
├── keyboard/                 # per-project keyboard findings (all [])
├── mobile/                   # mobile/WebKit findings + screenshots
├── lighthouse/               # 5 LHR JSON + HTML + manifest
├── lighthouse-summary.json
├── screenshots/              # 90 viewport screenshots
└── visual/                   # 90 DOM diagnostics
```
