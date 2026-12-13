# Baseline Comparison Report

**Baseline (starting point):** `hood-law-firm-old` `bb85b21` (frozen 2026-07-17, 114 files) <br />
**Target state:** `hood-law-firm` (React Router 8 stack, full inspection stack) <br />
**Version:** v1.1 (target-side re-extracted 2026-12-13; baseline frozen) <br />
**Date:** 2026-12-13 <br />
**Owner:** Hussam Al-Bashir <br />
**Primary question:** what did the optimization from the old state to the new state actually change, and how much? <br />
**Evidence:** baseline numbers were measured in this audit (`hood-law-firm-reports/`); target numbers are re-extracted 2026-12-13 from `reports/SUMMARY.md`, `reports/issues.json`, `reports/final-{lint,typecheck,test,build}.txt`, `reports/coverage-run.txt`, `reports/sonar-report.txt`, `reports/e2e/AUDIT.md` (+ `results.json` / `mobile-results.json` / `perf-results.json` / `monkey-results.json`), `.lighthouseci/lhr-*.json`, `reports/e2e/lighthouse{,-mobile}/`, `reports/e2e/axe/`, `reports/supply-chain-audit/raw/sbom.cdx.json`, and both `package.json` / `pnpm-lock.yaml` files. Target state includes the uncommitted WIP present at generation (per `SUMMARY.md`).

---

## 1. Method

1. Freeze the baseline and measure each dimension with the same class of tool the target uses (or the identical config where applicable).
2. Extract target values from its stored reports at the same date.
3. Classify each dimension: `PARITY` · `IMPROVED` · `REGRESSED` · `INTENTIONAL DIVERGENCE` · `NOT COMPARABLE`.
4. Separate product changes (intentional) from quality changes (the optimization).

**Comparability caveat:** the target is not a pure refactor. It changed product behavior (Leaflet → Google Maps embed, keen-slider → Embla, blog URL shape) and upgraded majors. Those are marked `INTENTIONAL DIVERGENCE`.

**Target-number caveat (v1.1):** earlier target documents reported stale counts (unit tests 160–347; E2E core 318–345). v1.1 supersedes them with single-source 2026-12-13 runs: unit tests **466 (57 files)**, E2E core **345 passed / 6 skipped**, mobile **275 / 15**. Where a runner was not re-run on 2026-12-13 (mutation, 2026-12-07), the date is stated.

---

## 2. Executive verdict

| Question | Answer |
|---|---|
| Is the target a strict superset? | **No** — it removed 13 packages and changed product behaviors. |
| Is the target more maintainable? | **Yes** — 0 → 466 unit tests (57 files), full E2E stack, lint/dead-code/dup/mutation/SAST/DAST gates, CI. |
| Is the target more secure? | **Yes** — nonce CSP + headers, hardened cookies, escaped email content, fail-closed submission, rate limiting, server-side validation, 0 open prod advisories. |
| Is the target faster? | **Yes** — Lighthouse desktop 75–94 → 100 (LHCI, 2026-12-13), CLS 0.480 → 0.002–0.003, scroll locked 72/72 → works on all touch-scroll devices (7/7, 2026-12-13). |
| Biggest baseline-only assets? | `Switch` component, route-level `ReadingProgressBar`, `NotFoundView`; verify before deleting. |
| Biggest target-only risk? | Major migrations: React Router 7→8, TypeScript 5.9→7, Vite 7→8, better-sqlite3 12→13. |

---

## 3. Optimization outcome at a glance (old → new)

| Theme | Old (measured) | New (target reports) | Delta | Class |
|---|---|---|---|---|
| Unit tests | **0** | **466** (57 files, 2026-12-13) | +466 | IMPROVED |
| Coverage gate | none | per-file **100%** on gated scope (964 stmts / 614 branches / 201 funcs / 867 lines) | added | IMPROVED |
| Mutation testing | none | Stryker, threshold met (2026-12-07 run: 100% excl. ignored) | added | IMPROVED |
| E2E core | none | **345 passed / 6 skipped** (`AUDIT.md`, 2026-12-13) | added | IMPROVED |
| Mobile/WebKit E2E | none | **275 passed / 15 skipped** | added | IMPROVED |
| Performance E2E | none | **56 passed** | added | IMPROVED |
| Monkey fuzz | 4/4 manual audit run (no harness in baseline) | 18 passed / 8 skipped + seed sweep + CI | added | IMPROVED |
| Biome diagnostics | **247** | **0** (270 files) | −247 | IMPROVED |
| Knip issues | **12** | **0** | −12 | IMPROVED |
| jscpd clones / lines | **18 / 257** | **0 / 0** (131 production sources) | −18 / −257 | IMPROVED |
| axe scans clean | **0 / 40** | **46 / 54** (remaining 8: 1 moderate `heading-order` node each) | +46 | IMPROVED |
| Scrollable diagnostics | **0 / 72** (all locked) | works on **7 / 7** touch-scroll devices (`scrollY > 0`, overlay not stuck) | fixed | IMPROVED |
| Lighthouse desktop perf | **75–94** | **100** (LHCI 2026-12-13, 4 URLs) | +~15 avg | IMPROVED |
| Lighthouse a11y | **80–92** | **100** | +~15 | IMPROVED |
| Lighthouse best-practices | — | **77–96** (`/en/contact` 77, others 96) | added | IMPROVED |
| Lighthouse SEO | **92** | **100** | +8 | IMPROVED |
| Desktop CLS | **0.094–0.480** | **0.002–0.003** (LHCI); 0.000–0.001 in `reports/e2e/lighthouse/` run | −0.09…−0.48 | IMPROVED |
| Mobile LCP | **1.8–5.0 s** | **0.3–1.2 s** (mobile Lighthouse run; desktop LHCI LCP 0.9–1.0 s) | improved | IMPROVED |
| Client JS | **1,196 kB** | **1,148 kB** | −48 kB | IMPROVED |
| Client CSS | **177 kB** | **99 kB** | −78 kB | IMPROVED |
| ZAP high/critical | **0** (full scan) | **0** (482 alerts: 381 Info / 59 Low / 42 Medium) | parity on risk; target cleared header rules | PARITY/IMPROVED |
| SonarQube issues | **25** | **3 open, all triaged** (0 bugs, 0 hotspots; 2× `S4036` local-CLI, 1× `S2699` diagnostic test) | −22 open, 0 actionable | IMPROVED |
| Semgrep findings | **0** | **2 accepted** (`minimum-release-age` policy deviations, 0 vulnerabilities) | documented deviation | INTENTIONAL |
| Snyk Code | **0** | **2 open, both triaged** (ignores pending Snyk UI) | 0 actionable | IMPROVED |
| CodeQL findings | **0** | **0** (source-only, 195/195 files, pack 2.5.0) | 0 | PARITY |
| Prod advisories | **2C / 37H / 26M / 6L** | **0 open** (1 `picomatch` CVE ignored, no upstream fix) | −71 advisories | IMPROVED |
| SBOM components | **556** | **885** | +329 (more deps) | INTENTIONAL |
| Declared packages | **52** (32 runtime + 20 dev) | **67** (28 runtime + 39 dev) | +15 (−4 runtime, +19 dev) | INTENTIONAL |
| Scripts | **4** | **35** | +31 | INTENTIONAL |
| Docker build | **FAIL** | **PASS** | fixed | IMPROVED |
| `pnpm start` | **FAIL** | (target start command works) | fixed | IMPROVED |
| CI | **none** | GitHub Actions | added | IMPROVED |

**Net verdict:** a substantial, evidence-backed modernization. The main cost is tooling complexity (+19 dev packages, +31 scripts) and major-version migration risk. Counting method: SBOM components are unique `name@version` (556 → 885); raw lockfile `packages`/`snapshots` entries are 786 → 887 (see §4.2).

---

## 4. Dimension comparison

Legend: `B` = baseline, `T` = target.

### 4.1 Platform & runtime

| Item | B | T | Class |
|---|---|---|---|
| React Router | 7.12.0 | 8.5.3 | IMPROVED (major) |
| React / React DOM | 19.2.7 | 19.3.1 | IMPROVED |
| Node (Docker) | 20-alpine (EOL), root | 24-alpine, digest-pinned, non-root | IMPROVED |
| Package manager pin | none | `pnpm@12.4.2` | IMPROVED |
| Vite | 7.3.6 | 8.4.0 | IMPROVED (major) |
| TypeScript | 5.9.3 | 7.0.2 | INTENTIONAL DIVERGENCE |
| Tailwind | 4.1.18 | 4.3.5 | IMPROVED |
| SSR | yes | yes | PARITY |

### 4.2 Dependency footprint

| Metric | B | T | Class |
|---|---|---|---|
| Declared packages | 52 (32 runtime + 20 dev) | 67 (28 runtime + 39 dev) | INTENTIONAL |
| SBOM components (unique `name@version`) | 556 | 885 | INTENTIONAL |
| Lockfile entries (`packages` + `snapshots` sections, all documents summed) | 786 | 887 | INTENTIONAL |
| Scripts | 4 | 35 | IMPROVED |
| Removed | — | `@libsql/client`, `accept-language-parser`, `direction`, `dotenv`, `i18next-browser-languagedetector`, `i18next-http-backend`, `keen-slider`, `leaflet`, `react-leaflet`, `@types/accept-language-parser`, `@types/leaflet`, `drizzle-kit`, `vite-tsconfig-paths` | INTENTIONAL |
| Added runtime | — | `@formatjs/intl-localematcher`, `embla-carousel*`, `negotiator` | INTENTIONAL |
| Added dev | — | Biome, Knip, Stryker (`core`, `vitest-runner`), Testing Library (`dom`, `jest-dom`, `react`), `fast-check`, `jsdom`, `web-vitals`, `@types/negotiator`, 11 `@iconify-json/*` packs, `embla-carousel` | IMPROVED |

> Baseline `package.json` already declared `@axe-core/playwright`, `@lhci/cli`, `@playwright/test`, `@vitest/coverage-v8`, `gremlins.js`, `vitest` in devDependencies, but shipped no tests or scripts using them (4 scripts total). The target adds the harness wiring, not those packages.

Full delta in Appendix A.

### 4.3 Codebase size & structure

| Metric | B | T | Class |
|---|---|---|---|
| App files (`ts/tsx/css`) | 86 | 196 total (139 non-test + 57 tests) | IMPROVED (modularization + test net) |
| App LOC (`ts`/`tsx`, excl. tests; CSS adds 433 lines in target) | 6,775 | 9,182 | INTENTIONAL (features + hardening) |
| Unit test files | 0 | 57 | IMPROVED |
| E2E specs | 0 | 30 spec files (+ 10 helpers/fixtures under `tests/`) | IMPROVED |
| Routes | 10 + 404 | 10 + 404 | PARITY |
| Route shape | `blog/:category?/:page?` | `blog/:page?` | INTENTIONAL DIVERGENCE (URL compatibility to decide) |
| Server-only modules | 3 | 12+ | IMPROVED |

### 4.4 Type safety

| Item | B | T | Class |
|---|---|---|---|
| `strict` | true | true | PARITY |
| Typecheck result | PASS (0 errors) | PASS (0 errors) | PARITY |
| `any` in content pipeline | yes (31 `noExplicitAny` hits) | typed content model | IMPROVED |
| `@ts-expect-error` | 4 undocumented | target reports tsc clean | IMPROVED |
| Typecheck in CI | no | yes | IMPROVED |

### 4.5 Testing & quality gates

| Gate | B | T | Class |
|---|---|---|---|
| Unit tests | 0 | 466 (57 files) | IMPROVED |
| Coverage threshold | none | per-file 100% (964/614/201/867 gated scope) | IMPROVED |
| Mutation | none | Stryker (2026-12-07 run: 100% excl. ignored) | IMPROVED |
| Property tests | none | fast-check | IMPROVED |
| Core E2E | none | 345 passed / 6 skipped | IMPROVED |
| Mobile E2E | none | 275 passed / 15 skipped | IMPROVED |
| Perf E2E | none | 56 passed | IMPROVED |
| Monkey | none | 18 passed / 8 skipped + sweep + CI | IMPROVED |
| Visual regression | none | 16 snapshots | IMPROVED |
| Lint | none (247 diagnostics when applied) | Biome 0 (270 files) | IMPROVED |
| Dead code | none (12 issues) | Knip 0 | IMPROVED |
| Duplication | none (18 clones / 257 lines) | jscpd 0 / 0 (131 production sources; test boilerplate excluded by the same `--ignore` as baseline) | IMPROVED |
| CI | none | GitHub Actions (unit, mutation, monkey) | IMPROVED |

### 4.6 Security posture

| Control | B | T | Class |
|---|---|---|---|
| Security headers | none (confirmed) | global headers + root | IMPROVED |
| CSP | none | enforced nonce CSP, `strict-dynamic`, style hash split | IMPROVED |
| Cookie flags | no `HttpOnly`, no `Secure` (confirmed) | `HttpOnly`, `Secure` in prod, signed | IMPROVED |
| Email HTML escaping | none (static) | `escapeHtml` + shared submission service | IMPROVED |
| reCAPTCHA | fail-open, unencoded token | shared fail-closed path | IMPROVED |
| Rate limiting | none | `RateLimiter` | IMPROVED |
| Server-side validation | shared client schema | strict server rules | IMPROVED |
| Redux SSR isolation | module singleton | `makeStore()` per request | IMPROVED |
| DB hardening | cwd path, read-write | path override, read-only fallback, WAL, busy timeout, FK, version guard | IMPROVED |
| Error disclosure | statusText rendered | route boundaries + prod copy | IMPROVED |
| SAST/DAST | Semgrep 0, Snyk Code 0, CodeQL 0, Sonar **25** | Sonar **3 open, all triaged** (0 bugs, 0 hotspots; 2× `S4036` local-CLI PATH, 1× `S2699` diagnostic test); Semgrep **2 accepted** (release-age policy); CodeQL **0** (source-only, 195/195 files); Snyk Code **2 triaged** (server-side ignores pending) — 0 confirmed actionable findings (`reports/issues.json`) | IMPROVED |
| Prod advisories | 71 (2C/37H/26M/6L) | 0 open (`picomatch` pinned `^4.0.7`; CVE-2026-138148 ignored in `.snyk`, no upstream fix, expires 2027-06-13) | IMPROVED |
| ZAP | baseline 13 WARN rules / 58 instances + full scan 38 instances / 11 rules, 0 FAIL, 0 high-critical | 482 alerts (381 Info / 59 Low / 42 Medium), 0 high/critical; baseline 8 WARN rules, 0 FAIL; ZAP Playwright suite 13 passed | IMPROVED |

### 4.7 Data layer

| Item | B | T | Class |
|---|---|---|---|
| Migrations | none | SQL migration + `pnpm db:migrate` | IMPROVED |
| Schema version guard | none | `EXPECTED_DATABASE_VERSION` | IMPROVED |
| Read-only operation | none | supported | IMPROVED |
| WAL | not configured | enabled when writable | IMPROVED |
| Error contract | inconsistent | hardened, unit/mutation tested | IMPROVED |
| ORM | Drizzle 0.45.2 | Drizzle 0.45.4 | PARITY |

### 4.8 Accessibility & UX

| Item | B | T | Class |
|---|---|---|---|
| axe scans clean | **0 / 40** | **46 / 54** (8 remaining scans carry 1 moderate `heading-order` node each) | IMPROVED |
| Document `lang`/`dir` | `lang="en"` on `/ar`, no `dir` | SSR-localized | IMPROVED |
| Scroll lock | 72/72 locked | scroll works: 7/7 touch-scroll device diagnostics `scrollY > 0`, overlay not stuck | IMPROVED |
| Dialog semantics | none | focus-trapped, `aria-modal`, Escape, restore | IMPROVED |
| Icon-only names | 80 `button-name` nodes | named | IMPROVED |
| Contrast | 124 `color-contrast` nodes | fixed | IMPROVED |
| Heading order | 40 `heading-order` nodes | 8 nodes total (1 per scan on about/services × en/ar × desktop/mobile, moderate) | IMPROVED |
| Keyboard suite | none | recorded diagnostics only (e.g. `keyboard-contact`, LOW, non-blocking); no failures | IMPROVED |

> The axe matrices differ: baseline = 10 routes × 4 device projects (40 scans); target (2026-12-13) = 54 scans (27 desktop + 27 mobile across routes/locales). The comparable signal is the clean-rate (0% → 85%) and the rule set, not the raw scan count. The sole remaining violation class is `heading-order` (h1 → h3 jump; 8 nodes total), superseding v1.0's 36/36 clean claim. Fresh axe output contains no `color-contrast`, `button-name`, `lang`, or `dir` violations, corroborating those rows.

### 4.9 Performance & mobile

| Item | B | T | Class |
|---|---|---|---|
| Fonts | remote Google Fonts | local preloaded woff2 | IMPROVED |
| Chunking | none (550 kB main chunk) | vendor chunks | IMPROVED |
| Client JS | 1,196 kB | 1,148 kB | IMPROVED |
| Client CSS | 177 kB | 99 kB | IMPROVED |
| Images | no strategy | lazy/dimensions/priority | IMPROVED |
| Cache headers | none | immutable assets/fonts | IMPROVED |
| Desktop Lighthouse perf | 75–94 | **100** (LHCI 2026-12-13: `/en`, `/en/blog`, `/en/contact`, `/ar`); 97–100 in `reports/e2e/lighthouse/` run | IMPROVED |
| Desktop Lighthouse a11y / SEO / best-practices | 80–92 / 92 / — | **100 / 100 / 77–96** | IMPROVED |
| Desktop CLS | 0.094–0.480 | 0.002–0.003 (LHCI); 0.000–0.001 (`reports/e2e/lighthouse/` run) | IMPROVED |
| Mobile LCP | 1.8–5.0 s | 0.3–1.2 s (mobile Lighthouse run, perf 100); desktop LHCI LCP 0.9–1.0 s. Note: one throttled mobile run recorded CLS ≥ 0.20 (within the 0.30 mobile budget) | IMPROVED |
| Touch targets | not measured (scroll lock blocks) | 0 offenders | IMPROVED |
| WebKit | not run (host) | 275 passed / 15 skipped (mobile/WebKit suite) | NOT COMPARABLE |

### 4.10 Supply chain & delivery

| Item | B | T | Class |
|---|---|---|---|
| Lockfile integrity | SBOM 556 components; lockfile 786 entries, 0 non-registry, 0 drift | SBOM 885 components; lockfile 887 entries, 0 drift | PARITY (both clean) |
| Prod advisories | 71 | 0 open (1 ignored, no upstream fix) | IMPROVED |
| Dev advisories | 6 more than prod | `snyk test --all-projects` ok: 0 open (1 unique `picomatch` CVE ignored in `.snyk`, no upstream fix, expires 2027-06-13) | IMPROVED (documented) |
| `.npmrc` | none | registry pin, `strict-ssl`, `ignore-scripts` | IMPROVED |
| SBOM | generated locally only | 885 components, CI-generated | IMPROVED |
| Package review | automated only (92 queue) | 885/885 records, 0 quarantine | IMPROVED |
| Dependabot | none | npm + Actions weekly | IMPROVED |
| Docker | FAIL, root, Node 20 | PASS, non-root, Node 24, digest | IMPROVED |
| Netlify | inconsistent paths/redirects | plugin-driven + headers/cache | IMPROVED |
| CI audit gate | none | blocking `pnpm audit --prod` | IMPROVED |
| Licenses | MIT 359, Apache 19, BSD…, Hippocratic 2, MPL 2 | inventoried, no GPL | PARITY/IMPROVED |

### 4.11 Documentation & auditability

| Item | B | T | Class |
|---|---|---|---|
| README | product-level | product-level + testing | IMPROVED |
| Audit reports | none | SUMMARY, e2e README/AUDIT, supply-chain REPORT + phases | IMPROVED |
| Machine-readable evidence | none | issues.json, findings.json, SARIF, SBOM, mutation JSON | IMPROVED |
| Reproducibility notes | none | versions, manifest, commands | IMPROVED |

---

## 5. Feature parity & divergence

### 5.1 Present in baseline, absent in target (verify before deleting)

| Path | Why it matters | Action |
|---|---|---|
| `app/components/Switch/index.tsx` | Used by `ConsultationForm` in the baseline | Confirm the target's `FormField` replacement; port only if behavior is lost |
| `app/routes/article/components/ReadingProgressBar/index.tsx` | Moved to `app/components/ReadingProgressBar` | Relocation, not removal |
| `app/routes/service/components/NotFoundView/index.tsx` | Replaced by `ErrorView` | Confirm UX parity for missing service slugs |
| `blog/:category?/:page?` URL shape | Links/bookmarks/SEO may depend on it | Owner decision: keep baseline URLs unless a suite needs the target shape |

### 5.2 Present in target, absent in baseline

- **Security:** `csp.server.ts`, `cookies.server.ts`, `entry.server.tsx`, `services/{http,rateLimit,submission}.server.ts`, `validation.server.ts`, `escapeHtml.ts`, `critical-css.ts`.
- **Architecture:** `types/index.ts`, `parseArticleContent.ts`, `parsePageParam.ts`, `promises.ts`, `meta.ts`, `getDirection.ts`, `viewedArticles.ts`, `migrationVersion.server.ts`, migrations, `icons.ts`/`icons.json`, `app/utils/focusTrap.ts` (extracted 2026-12-13 to remove the last production clone).
- **UI/forms:** `components/form/*`, route error boundaries, pagination/header components, service sections, `RouteErrorBoundary`.
- **Quality:** 57 unit-test files (466 tests), the full `tests/` tree (30 specs), all tool configs.

### 5.3 Behavioral changes to verify

| Change | Baseline | Target | Risk |
|---|---|---|---|
| Map | Leaflet/React-Leaflet | Google Maps iframe | Medium (privacy, offline, styling) |
| Carousel | keen-slider | Embla | Low/Medium |
| Language detection | `accept-language-parser` | `negotiator` + `intl-localematcher` | Low |
| Direction detection | `direction` | `getDirection` | Low |
| Blog category routing | path segment | page-only path | Medium (URL compatibility) |
| React Router | 7.12 | 8.5.3 | High (breaking APIs) |
| TypeScript | 5.9 | 7.0 | Medium (tooling ecosystem) |
| better-sqlite3 | 12 | 13 (prebuilt, no install script) | Medium (native) |

---

## 6. Gap classification & recommended port order

| ID | Gap | Effort | Risk | Priority |
|---|---|---|---|---|
| G-01 | No test net | L | High | P0 |
| G-02 | No CI/lint/dead-code gates | M | High | P0 |
| G-03 | Email injection, fail-open captcha, no rate limit | M | High | P0 |
| G-04 | No headers/CSP/entry.server | M | High | P1 |
| G-05 | Broken start/Docker/Netlify | S | High | P1 |
| G-06 | Cookie flags + singleton store | S | Medium | P1 |
| G-07 | DB migrations/versioning/readonly | M | Medium | P1 |
| G-08 | A11y (0/40 axe clean, dialog, lang/dir, scroll) | M | High | P1 |
| G-09 | Perf (fonts, chunks, images, cache, CLS) | M | Medium | P2 |
| G-10 | Mobile/touch targets | M | Medium | P2 |
| G-11 | Supply-chain monitoring/SBOM | S | Medium | P2 |
| G-12 | Major upgrades (RR8, TS7, Vite8, sqlite13) | XL | High | P3 (tests first) |
| G-13 | Documentation/audit archiving | S | Low | P3 |

Effort: S ≤ 1 day · M ≤ 1 week · L ≤ 2 weeks · XL > 2 weeks (single engineer, excluding review).

**Order:** instrument (G-01/02) → security-critical server paths (G-03/06) → delivery correctness (G-05) → headers/CSP (G-04) → data layer (G-07) → accessibility/scroll (G-08) → performance/mobile (G-09/10) → supply chain (G-11) → majors (G-12) → docs (G-13).

---

## 7. Metric matrix (same command both sides)

| Metric | Command | B | T |
|---|---|---|---|
| Typecheck | `pnpm typecheck` | PASS (0) | PASS (0) |
| Lint | biome check | 247 | 0 (270 files) |
| Dead code | knip | 12 | 0 |
| Duplication | jscpd app | 18 clones / 257 lines | 0 clones / 0 lines (131 prod. sources) |
| Unit | `pnpm test` | 0 (13 with added harness) | 466 passed (57 files) |
| Coverage | `pnpm test:coverage` | n/a (harness only 93.1% on 5 modules) | per-file 100% gated (964/614/201/867) |
| Mutation | `pnpm test:mutation` | not run (no tests) | threshold met (2026-12-07 run) |
| E2E core | `pnpm test:e2e` | 42 passed / 50 failed (ported matrix) | 345 passed / 6 skipped |
| Mobile | mobile config | same matrix, Chromium emulation | 275 passed / 15 skipped |
| Perf | Lighthouse CI | desktop 75–94 | desktop 100 (LHCI 2026-12-13); a11y 100, SEO 100, best-practices 77–96 |
| a11y | axe | 0/40 clean | 46/54 clean (8 × 1 moderate `heading-order` node) |
| ZAP | ZAP baseline + full scan | 0 high-critical; 13 WARN baseline rules; full scan 38 instances | 0 high-critical; 482 alerts (381I/59L/42M); baseline 8 WARN |
| SonarQube | `sonar-scanner` + report | 25 open issues | 3 open, all triaged (0 bugs, 0 hotspots) |
| CodeQL | security-extended SARIF | 0 | 0 (source-only, 195/195 files) |
| Semgrep | scanner (p/ci + typescript) | 0 | 2 accepted policy deviations |
| Snyk Code | scanner | 0 | 2 open, triaged (UI ignores pending) |
| Snyk deps / prod advisories | `snyk test --all-projects` / `pnpm audit --prod` | 71 | ok: 0 open (1 `picomatch` CVE ignored, no upstream fix) |
| SBOM (unique `name@version`) | CycloneDX | 556 | 885 |
| Lockfile entries (raw `packages`/`snapshots`) | `pnpm-lock.yaml` | 786 | 887 |
| Docker | `docker build .` | FAIL | PASS |
| Start | `pnpm start` | FAIL | PASS |
| Client JS | build assets (`build/client/assets/*.js`) | 1,196 kB | 1,148 kB |
| Client CSS | build assets (`build/client/assets/*.css`) | 177 kB | 99 kB |

---

## 8. Risks & rollback

| Risk | Mitigation |
|---|---|
| Porting target code assumes target-only deps/APIs | Port by concern, not by file; re-implement on baseline versions first |
| No baseline tests → silent regressions | Wave 0 characterization tests + smoke E2E before any port |
| DB schema drift | Diff schemas, write a migration, back up the DB copy |
| URL/SEO regression from route-shape change | Keep baseline URLs; add redirects only if adopting the target shape |
| Major upgrade cascade | One major per branch, full suite after each |
| WebKit unavailable | Record as environment gap; use Chromium mobile emulation |
| Real client data in the DB | Work on copies; redact evidence |

Rollback: baseline frozen at `bb85b21` with manifest hash; the untouched snapshot in `tmp/audit/` is the restore point.

---

## Appendix A — Dependency delta

**Removed from baseline (13):** runtime `@libsql/client`, `accept-language-parser`, `direction`, `dotenv`, `i18next-browser-languagedetector`, `i18next-http-backend`, `keen-slider`, `leaflet`, `react-leaflet`; dev `@types/accept-language-parser`, `@types/leaflet`, `drizzle-kit`, `vite-tsconfig-paths`.

**Declared packages (re-extracted from both `package.json` files, 2026-12-13):** baseline **52** (32 runtime + 20 dev) → target **67** (28 runtime + 39 dev). v1.0's baseline dev count (14) was corrected: the baseline already declared `@axe-core/playwright`, `@lhci/cli`, `@playwright/test`, `@vitest/coverage-v8`, `gremlins.js`, and `vitest`.

**Added in target (28):** runtime `@formatjs/intl-localematcher`, `embla-carousel-auto-scroll`, `embla-carousel-autoplay`, `embla-carousel-react`, `negotiator`; dev `embla-carousel`, `@biomejs/biome`, 11 `@iconify-json/*`, `@stryker-mutator/{core,vitest-runner}`, `@testing-library/{dom,jest-dom,react}`, `@types/negotiator`, `fast-check`, `jsdom`, `knip`, `web-vitals`. Scripts: 4 → 35.

**Counting note:** SBOM components (unique `name@version`) are 556 → 885; raw lockfile `packages`/`snapshots` entries (all documents summed) are 786 → 887. The two numbers answer different questions (distinct packages to maintain vs physical resolution instances) and are not interchangeable.

**Version changes:** `@getbrevo/brevo` 3→6 · `@hookform/resolvers` 5→7 · `@iconify/react` 6.0.2→6.0.4 · `@netlify/vite-plugin-react-router` 2→4 · `@react-router/{node,serve,dev}` 7.12→8.5.3 · `@reduxjs/toolkit` 2.12→2.15 · `better-sqlite3` 12.11→13.2 · `drizzle-orm` 0.45.2→0.45.4 · `i18next` 25→27 · `isbot` 5.1.44→5.2.4 · `react`/`react-dom` 19.2.7→19.3.1 · `react-aria-components` 1.19→1.22 · `react-hook-form` 7.80→7.92 · `react-i18next` 16→18 · `react-intersection-observer` 10→11 · `react-phone-number-input` 3.4.17→3.4.18 · `react-redux` 9.3.0→9.3.1 · `react-router` 7.12→8.5.3 · `sonner` 2.0.7→2.0.8 · `zod` 4.4.3→4.6.7 · `@tailwindcss/vite` 4.3.1→4.3.5 · `@types/better-sqlite3` 7.6.13→9.6.0 · `@types/node` 22→24 · `@types/react` 19.2.17→19.3.3 · `@types/react-dom` 19.2.3→19.3.0 · `tailwindcss` 4.1.18→4.3.5 · `tsx` 4.22.4→4.23.15 · `typescript` 5.9.3→7.0.2 · `vite` 7.3.6→8.4.0.

## Appendix B — Config presence matrix

| Config | B | T |
|---|---|---|
| `biome.json` | — | yes |
| `knip.json` | — | yes |
| `vitest.config.ts` / `vitest.setup.ts` | — | yes |
| `playwright.config.ts` + mobile/perf/monkey/zap configs | — | yes (5) |
| `lighthouserc.js` / `.mobile.js` | — | yes |
| `stryker.config.json` / `.quick` / `.stryker-tsconfig` | — | yes |
| `sonar-project.properties` / `sonar-report.sh` | — | yes |
| `.snyk` | — | yes |
| `.npmrc` | — | yes |
| `.env.example` | — | yes |
| `.github/workflows/test.yml` | — | yes |
| `.github/dependabot.yml` | — | yes |
| `app/databases/migrations/` | — | yes |
| `scripts/` | — | yes (7) |
| `reports/` | — | yes |
| `netlify.toml` | minimal | headers/cache/env |
| `Dockerfile` | broken | hardened |
| `tsconfig.json`, `vite.config.ts`, `react-router.config.ts`, `pnpm-workspace.yaml` | yes | yes |

## Appendix C — Route inventory

| Route | B | T | Note |
|---|---|---|---|
| `/:lang` home | yes | yes | |
| `/:lang/about` | yes | yes | |
| `/:lang/services` | yes | yes | |
| `/:lang/service/:slug` | yes | yes | |
| `/:lang/contact` | yes | yes | |
| `/:lang/blog/...` | `/:category?/:page?` | `/:page?` | URL shape divergence |
| `/:lang/article/:slug` | yes | yes | |
| `/:lang/careers/:page?` | yes | yes | |
| `/:lang/legal/:slug` | yes | yes | |
| `*` 404 | yes (HTTP 200 in baseline) | yes | Baseline soft-404 measured |
