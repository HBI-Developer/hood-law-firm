# Comprehensive Technical Audit & Modernization Report

**Project:** `hood-law-firm-old` (Hood Bin Adel Law Firm portal) <br />
**Path:** `hood-law-firm-old` <br />
**Version:** v1.0 (measured pass) <br />
**Date:** 2026-12-09 <br />
**Owner:** Hussam Al-Bashir <br />
**Mode:** report-only (no remediation) <br />
**Reference methodology:** `hood-law-firm` inspection stack (`reports/SUMMARY.md`, `reports/e2e/AUDIT.md`, `reports/e2e/README.md`, `reports/supply-chain-audit/REPORT.md`) <br />
**Frozen baseline:** HEAD `bb85b21bedeebf51eab11c40786f5234661ce1ad` (2026-07-17), 114 tracked files, manifest SHA-256 `75a34be966fac70210c6ee1b262c19d674367820f30a1847a4f50715754a203a` <br />

**Confidence labels:** `CONFIRMED` = reproduced in this audit · `STATIC` = source evidence only · `TO VERIFY` = not measured · `BLOCKED` = tooling/environment prevented measurement.

---

## 1. Executive summary

`hood-law-firm-old` is a working React Router 7 / React 19 SSR portal with a clean route-per-page structure. It installs, typechecks and builds successfully. It has **no quality, security, or delivery safety net**, and the runtime audit found blocking UX and accessibility defects.

Headline measured results:

| Area | Result | Evidence |
|---|---|---|
| Typecheck | **PASS** (exit 0) | `typecheck.txt` |
| Build | **PASS** (exit 0) | `build.txt` |
| `pnpm start` | **FAIL** — points at non-existent `build/server/index.js` | `start.txt` |
| Docker build | **FAIL** — `npm ci` requires a `package-lock.json` that is not committed | `docker-build.txt` |
| Unit tests in baseline | **0** | `find app -name '*.test.*'` |
| Characterization tests (harness added in copy) | **13 passed**, 93.1% statements on 5 modules | `test.txt` |
| Biome diagnostics | **247** (192 errors, 51 warnings, 4 infos) | `lint.txt` |
| Knip issues | **12** (4 deps, 2 devDeps, 5 exports, 1 type) | `knip.txt` |
| jscpd duplication | **18 clones / 257 lines (3.44%)** | `jscpd.txt` |
| axe accessibility | **0 / 40 scans clean**, 344 violation nodes, 9 rule types | `e2e/axe/` |
| Scrollability | **0 / 72 diagnostics can scroll** | `e2e/visual/` |
| Lighthouse desktop | perf **75–94**, a11y **80–92**, SEO **92**, CLS up to **0.480** | `e2e/perf-results.json` |
| Lighthouse mobile | perf **77–97**, a11y **80–92**, LCP **1.8–5.0 s** | `e2e/perf-results.json` |
| ZAP baseline | 0 FAIL, **13 WARN rules / 58 instances** | `e2e/security/` |
| ZAP full scan | **38 alert instances, 11 rule types, 0 high/critical** | `e2e/security/zap-full.json` |
| Monkey fuzz | **4 / 4 passed** the oracle | `e2e/monkey-results.json` |
| Prod dependency advisories | **2 critical / 37 high / 26 moderate / 6 low** (71 advisories) | `supply-chain-audit/REPORT.md` |
| Semgrep | 0 findings (76 rules) | `semgrep.txt` |
| Snyk Code | 0 results | `snyk-code.json` |
| SonarQube | **25 open issues** (18 major bugs, 3 major smells, 3 minor smells, 1 minor vulnerability) | `sonar-report.txt` |
| CodeQL | **0 findings** (85/85 source files) | `codeql.sarif` |

**Verdict:** the codebase is functional and its architecture is sound, but it is not production-safe as frozen. The blocking issues are scroll lock, accessibility, advisory-heavy dependencies, and a broken deployment path.

---

## 2. Scope, method & limits

**In scope:** application source, server actions, data layer, build/deploy config, dependencies, runtime behavior (functional, a11y, responsive, performance, security), supply chain.

**Out of scope (report-only):** remediation, legal content, redesign.

**Method:** the baseline was frozen and copied to a temporary audit directory; all execution happened there. The target's tools and report structure were reused: Biome, Knip, jscpd, tsc, Vitest, Playwright + axe, Lighthouse CI, gremlins.js, OWASP ZAP, Semgrep, Snyk, CodeQL, SonarQube, CycloneDX SBOM, `pnpm audit`.

**Limits:**
- No WebKit/Safari real engine (host limitation); mobile results are Chromium emulation.
- SonarQube coverage is 0% because the baseline ships no tests; Sonar ran against 87 source files on the live server.
- CodeQL required a temporary patched copy of the query packs in `/tmp` (installed packs contain JSONC this CLI cannot parse); no system files were changed. 0 findings.
- Manual supply-chain code review is incomplete (92-package queue).
- Email-sending paths were not exercised (no `.env` in the baseline; no mail should be sent during an audit). Email findings are `STATIC`.
- Single Lighthouse run per URL; scores have run-to-run variance.

---

## 3. Project profile

| Attribute | Value |
|---|---|
| Framework | React Router 7.12.0, SSR |
| UI | React 19.2.7, Tailwind 4.1.18, react-aria-components 1.19.0 |
| Data | SQLite via better-sqlite3 12.11.1, Drizzle ORM 0.45.2 |
| Language | TypeScript 5.9.3, `strict: true` |
| Package manager | pnpm (lockfile only; no `packageManager` pin) |
| App source | 86 files (`ts/tsx/css`), ~6,775 LOC excluding tests |
| Declared packages | 46 (32 prod + 14 dev) |
| Lockfile packages | 556 |
| Routes | 10 route modules under `:lang` + catch-all 404 |
| Deployment | Docker (Node 20 Alpine, root) + Netlify |

---

## 4. Findings

### 4.1 Security

#### SEC-01 · HIGH · Email HTML injection in both form actions · STATIC
- **Evidence:** `app/routes/contact/actions/sendEmail.ts` interpolates `firstName`, `lastName`, `email`, `phone`, `subject`, `message` into `htmlContent`; `app/routes/careers/actions/sendApplication.ts` interpolates identity fields, `job`, every cover-letter paragraph, and `resume.name` (attachment metadata).
- **Impact:** arbitrary HTML in the notification email read by firm staff (spoofed links, hidden content), attachment-name manipulation.
- **Fix:** one `escapeHtml()` helper + a shared email template (target: `app/utils/escapeHtml.ts`, `app/services/submission.server.ts`).

#### SEC-02 · HIGH · reCAPTCHA verification fails open · STATIC
- **Evidence:** both actions continue when `RECAPTCHA_SECRET_KEY` is missing (only `console.error`) or when the verification `fetch` throws. The token is interpolated unencoded into an `application/x-www-form-urlencoded` body.
- **Impact:** bot protection disappears on misconfiguration/network error; token can alter the verification request body.
- **Fix:** fail closed, validate token shape, use `URLSearchParams`, check score/action/hostname.

#### SEC-03 · HIGH · No rate limiting or abuse controls · STATIC
- **Evidence:** unauthenticated actions that send email and accept a file upload; no limiter, queue, or timeout.
- **Impact:** email flooding, Brevo quota/cost abuse, upload resource pressure.
- **Fix:** per-IP limiter (target: `app/services/rateLimit.server.ts`), pre-buffering size cap, request timeout.

#### SEC-04 · MEDIUM · Locale cookie lacks `HttpOnly`/`Secure` · CONFIRMED
- **Evidence:** `curl -I http://localhost:3000/en` → `set-cookie: language=...; Max-Age=31536000; Path=/; SameSite=Lax`; source `app/root.tsx` (`httpOnly: false`).
- **Fix:** `httpOnly: true`, `secure` in production (target `app/cookies.server.ts`).

#### SEC-05 · MEDIUM · No security headers or CSP · CONFIRMED
- **Evidence:** `curl -I` returns only `Set-Cookie`, `Date`, `Connection`, `Keep-Alive`; `netlify.toml` has no `[[headers]]`; ZAP reports CSP not set, missing anti-clickjacking, `X-Content-Type-Options`, `Permissions-Policy` (5 instances each).
- **Fix:** add global headers + enforced nonce CSP; requires `entry.server.tsx`.

#### SEC-06 · MEDIUM · Redux store is an SSR module singleton · STATIC
- **Evidence:** `app/store/index.ts` exports one `store`, imported by `app/root.tsx`.
- **Impact:** cross-request state leakage under SSR.
- **Fix:** `makeStore()` per request (target pattern).

#### SEC-07 · MEDIUM · Inconsistent DB error handling; no read-only mode · STATIC
- **Evidence:** `app/classes/SQLite.server.ts` mixes `[data, error]` returns with unguarded `await`s (`getCareersCount`, `getCareers`, `getArticles`, `getArticleCategories`, `getArticleCount`, `updateArticleViews`); `app/databases/config.server.ts` opens the DB read-write from `process.cwd()` with no path override, busy timeout, foreign keys, WAL, or read-only fallback.
- **Impact:** unhandled 500s; operational inflexibility; lock contention.

#### SEC-08 · LOW · Error details rendered in production · STATIC
- **Evidence:** `app/root.tsx` renders `details = error.statusText || details` unconditionally.

#### SEC-09 · LOW · Missing secret/registry hygiene · STATIC
- **Evidence:** no `.env.example`; no `.npmrc`; `.dockerignore` does not exclude `.env` or `.git`.
- **Fix:** add `.env.example`, commit `.npmrc`, extend `.dockerignore`.

### 4.2 Architecture & correctness

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| ARC-01 | MEDIUM | No custom `entry.server.tsx`, so nonce CSP/streaming customization is impossible without new plumbing | absent; target has one |
| ARC-02 | MEDIUM | Duplicated logic across contact/careers actions and DB methods; fixes must be applied twice | both actions; `SQLite.server.ts` prev/next |
| ARC-03 | MEDIUM | Untyped article content pipeline (`any` everywhere) can crash on malformed CMS JSON | `ArticleContent`, `ArticleCard`, `TeamSection`, `getArticleSummary` |
| ARC-04 | LOW | 4 unexplained `@ts-expect-error` | `Switch:81`, `about:23`, `article:78`, `blog:53` |
| ARC-05 | MEDIUM | No migrations or schema-version guard; DB shipped as an opaque binary | `app/databases/hoodbinadel`, `config.server.ts` |
| ARC-06 | LOW | Route shape differs from target (`blog/:category?/:page?` vs `blog/:page?`) — URL compatibility to decide | `app/routes.ts` |

**Strengths:** typecheck passes; build passes; routes are small and cohesive; Drizzle queries are parameterized (no SQL injection found by Semgrep/Snyk Code).

### 4.3 Quality engineering

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| QA-01 | HIGH | Zero automated tests (unit/integration/E2E) | 0 test files |
| QA-02 | MEDIUM | No lint/format/dead-code/duplication gates | no configs; measured 247 Biome, 12 Knip, 18 clones |
| QA-03 | MEDIUM | No CI pipeline | no `.github/` |
| QA-04 | LOW | `any` debt and unused code | 31 `noExplicitAny`, 4 unused vars, 2 unused imports |

#### Static analysis · CONFIRMED

| Tool | Result | Detail |
|---|---|---|
| SonarQube (87 files) | **25 open issues** | 18 MAJOR bugs (S9383 floating promises), 3 MAJOR code smells (S6848 non-native interactive elements), 3 MINOR smells (parseInt/isNaN), 1 MINOR vulnerability (Dockerfile runs as root, S6471). Coverage 0%, duplication 1.3%. |
| CodeQL (85 files, security-extended) | **0 findings** | `codeql.sarif` |
| Semgrep (`p/ci` + `p/typescript`) | **0 findings** | `semgrep.txt` |
| Snyk Code | **0 results** | `snyk-code.json` |

The Sonar bug count is dominated by unhandled promises (18 of 25), consistent with the baseline's lack of async error handling; the three non-native interactive elements match the runtime axe findings.

The measured diagnostic counts are close to the target's own pre-fix baseline (target: 248 Biome → 0; 6 Knip → 0; 18 clones/252 lines → 0; Sonar 25 → 0), so the target's remediation playbook applies almost directly.



### 4.4 Accessibility (runtime) · CONFIRMED

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| A11Y-01 | HIGH | axe: 0/40 scans clean; 344 nodes across 9 rules. `button-name` critical on all 40 scans; `color-contrast` serious on 36 (124 nodes); `label`/`select-name` critical on forms; heading order and region issues | `e2e/axe/` |
| A11Y-02 | MEDIUM | Job dialog has no `role="dialog"`, `aria-modal`, focus trap, or Escape handling | `e2e/edge/`, `JobDetailsDialog` |
| A11Y-03 | MEDIUM | Wrong document language/RTL: `<html lang="en">` even for `/ar`, no `dir` | `curl /ar` |
| A11Y-04 | HIGH | Scroll locked at every viewport (see PERF-01) | `e2e/visual/` |

Target reference after fixes: 36/36 axe scans clean, keyboard findings empty, Lighthouse a11y 100.

### 4.5 Performance & mobile

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| PERF-01 | HIGH | Document cannot scroll: 72/72 diagnostics `canScroll:false`, `overflowY:hidden`, page height 3.7k–5.5k px | `e2e/visual/`, `app/root.tsx` inline style |
| PERF-02 | MEDIUM | Remote render-blocking Google Fonts stylesheet while local woff2 faces exist | `app/root.tsx` `links` |
| PERF-03 | MEDIUM | No vendor/route chunking; 550 kB main chunk (138 kB gzip); 1,196 kB total client JS | `build.txt` |
| PERF-04 | MEDIUM | Lighthouse: desktop perf 75–94, CLS up to 0.480 (`/ar`); mobile LCP up to 5.0 s | `e2e/perf-results.json` |
| PERF-05 | MEDIUM | No image lazy-loading/dimensions or cache headers | source + `netlify.toml` |
| MOB-01 | MEDIUM | Mobile emulation reproduces the same scroll lock and a11y failures; real WebKit not tested | `e2e/mobile-results.json` |

Bundle comparison: baseline **1,196 kB** client JS / **177 kB** CSS vs target **1,112 kB** JS / **96 kB** CSS (target is smaller despite more features).

### 4.6 Delivery & deployment

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| DEP-01 | HIGH | `pnpm start` points at `build/server/index.js`, which does not exist; `react-router-serve build/server/server-build.js` works | `start.txt` |
| DEP-02 | HIGH | Docker build fails: `npm ci` with no `package-lock.json` | `docker-build.txt` |
| DEP-03 | HIGH | Netlify `included_files = ["hoodbinadel"]` does not match `app/databases/hoodbinadel`; manual redirects may conflict with the Vite plugin | `netlify.toml` (STATIC) |
| DEP-04 | MEDIUM | Node 20 (EOL) base image, root user, no digest pin, `.env` not excluded | `Dockerfile`, `.dockerignore` |
| DEP-05 | MEDIUM | No CI, no deploy smoke test | absent |

### 4.7 Supply chain

Full detail: `supply-chain-audit/REPORT.md`.

| ID | Sev | Finding |
|---|---|---|
| SC-01 | CRITICAL | React Router 7.12.0 in vulnerable ranges (incl. unauthenticated RCE via turbo-stream deserialization, XSS, open redirects, DoS) |
| SC-02 | CRITICAL | `cross-spawn@7.0.6` command injection (Windows) |
| SC-03 | CRITICAL | `proxy-addr@2.0.7` IP spoofing |
| SC-04 | HIGH | `axios@1.18.1`, `brace-expansion`, `js-yaml`, `nanoid`, `postcss`, `ws`, `source-map-js`, `body-parser`, `compression`, `follow-redirects`, `zod@4.4.3` |
| SC-05 | MEDIUM | No `.npmrc`, no Dependabot/CI audit gate, no SBOM in repo |
| SC-06 | MEDIUM | Manual package review incomplete (92-package queue) |
| SC-07 | LOW | Hippocratic-2.1 / MPL-2.0 licenses in the tree |

Lockfile hygiene itself is good: 556/556 integrity hashes, 0 non-registry resolutions, 0 drift, 0 installed-not-in-lockfile, 0 deprecated packages.

---

## 5. Scorecard

| Dimension | Grade | Measured basis |
|---|---|---|
| Architecture | C | Clean routes; duplicated actions; untyped content pipeline; no server-boundary discipline |
| Type safety | C | `strict` passes, but 31 `any` + 4 `@ts-expect-error` |
| Security (app) | D | No headers/CSP, insecure cookie, fail-open captcha, email injection, no rate limit |
| Data layer | C− | Parameterized Drizzle; inconsistent errors; no migrations/versioning/read-only |
| Testing | F | 0 baseline tests (13 characterization tests only with the harness) |
| Accessibility | F | 0/40 axe scans clean; no dialog semantics; wrong `lang`/`dir` |
| Performance | D+ | Lighthouse 75–94 desktop; CLS up to 0.48; remote fonts; 550 kB main chunk |
| Mobile/responsive | D | Scroll lock reproduced on all device emulations; WebKit untested |
| Supply chain | D− | 2 critical + 37 high advisories; no monitoring; manual review incomplete |
| Build/deploy | D | Build passes; start script, Docker and Netlify paths broken; Node 20 EOL |
| Documentation | C | Good README; no audit/test documentation |

---

## 6. Modernization roadmap (recommendations only)

### Wave 0 — Safety net (must precede any refactor)
| WP | Change | Acceptance |
|---|---|---|
| W0.1 | Reproducible install/build on Node 24 + pnpm, frozen lockfile | `pnpm install --frozen-lockfile && pnpm build` green |
| W0.2 | Add Biome, Knip, jscpd configs | diagnostics recorded; 247 / 12 / 18 known |
| W0.3 | Vitest harness + characterization tests | ≥ 1 test per pure module; green |
| W0.4 | CI workflow (typecheck, lint, unit, build, audit) | green on PR |

### Wave 1 — P0 security & correctness
| WP | Change | Acceptance |
|---|---|---|
| W1.1 | `escapeHtml` + shared email templates | payload cannot inject HTML |
| W1.2 | Fail-closed reCAPTCHA + `URLSearchParams` | missing secret/network error blocks send |
| W1.3 | Rate limiter on both actions | 429 after the window limit |
| W1.4 | Cookie hardening + per-request Redux store | `HttpOnly`, `Secure`; no cross-request state |
| W1.5 | Server-side strict validation + upload limits | invalid phone/MIME/size rejected |
| W1.6 | DB path override, read-only fallback, WAL, busy timeout, version guard | boots read-only; version mismatch refuses start |

### Wave 2 — Headers & CSP
| WP | Change | Acceptance |
|---|---|---|
| W2.1 | `entry.server.tsx` + per-request nonce | nonce on all script tags |
| W2.2 | Enforce CSP + global headers | ZAP CSP/clickjacking/XCTO warnings cleared |
| W2.3 | Production-safe error boundary | no internal details in prod |

### Wave 3 — Accessibility & UX
| WP | Change | Acceptance |
|---|---|---|
| W3.1 | Fix `button-name`, `label`, `select-name`, `heading-order`, `region`, duplicate `main` | axe 0 violations on 9 routes × 2 locales |
| W3.2 | Real dialog semantics + focus management | keyboard probe passes |
| W3.3 | Localized `lang`/`dir`, remove scroll lock | 90/90 scroll works; correct document language |
| W3.4 | Contrast token fixes | `color-contrast` 0 |

### Wave 4 — Performance & mobile
| WP | Change | Acceptance |
|---|---|---|
| W4.1 | Self-host fonts + preload | remote stylesheet removed |
| W4.2 | Vendor/route chunking, image dimensions/lazy loading | Lighthouse perf ≥ 90 desktop; CLS ≤ 0.1 |
| W4.3 | Cache headers | immutable assets/fonts |
| W4.4 | Touch-target and responsive fixes | 0 offenders; overflow ≤ 2 px |

### Wave 5 — Delivery & supply chain
| WP | Change | Acceptance |
|---|---|---|
| W5.1 | Fix `start`, Dockerfile (pnpm, digest, non-root, Node 24), `.dockerignore` | `docker build` green; non-root |
| W5.2 | Fix Netlify paths/redirects | deploy smoke passes |
| W5.3 | Dependabot + SBOM + blocking audit | CI artifacts produced |
| W5.4 | Upgrade majors one at a time (React Router 8, better-sqlite3 13, Vite 8, TS 7) | full suite green after each |

### Wave 6 — Documentation & handover
| WP | Change | Acceptance |
|---|---|---|
| W6.1 | README: stack, testing, security, audit links | accurate commands |
| W6.2 | Archive AUDIT + COMPARE + evidence | `hood-law-firm-reports/` complete |

---

## 7. Strengths to preserve

- Small, readable route modules and a conventional React Router layout.
- TypeScript strict mode passes with no errors.
- Drizzle ORM parameterizes queries; no injection found by Semgrep (76 rules) or Snyk Code.
- Lockfile integrity is clean (556/556, registry-only, no drift).
- Monkey fuzzing found no page/console errors or error-boundary hits on 4 core routes.
- Both locales, both themes of routing and the full content set render server-side.

---

## 8. Open items

1. Manual supply-chain review of the 92-package queue.
2. WebKit/Safari real-engine run on a supported host.
3. Confirm email-injection impact with a benign payload in an isolated mail sink (not the firm's inbox).
4. Decide route-shape compatibility (`blog/:category/:page`).

## Appendix A — Evidence index

| Claim | Evidence |
|---|---|
| Typecheck/build pass | `typecheck.txt`, `build.txt` |
| Start script broken | `start.txt` |
| Docker build broken | `docker-build.txt` |
| Lint/dead code/dup | `lint.txt`, `knip.txt`, `jscpd.txt` |
| Unit characterization | `test.txt` |
| Axe/keyboard/visual/mobile | `e2e/axe/`, `e2e/visual/`, `e2e/screenshots/`, `e2e/mobile-results.json` |
| Lighthouse/perf | `e2e/lighthouse*/`, `e2e/perf-results.json` |
| Monkey | `e2e/monkey-results.json` |
| ZAP | `e2e/security/` |
| Semgrep/Snyk | `semgrep.txt`, `snyk-deps.json`, `snyk-code.json` |
| Sonar/CodeQL | `sonar-report.txt`, `sonar-issues.json`, `codeql.sarif`, `codeql.txt` |
| Supply chain | `supply-chain-audit/REPORT.md`, `supply-chain-audit/raw/` |
| Baseline freeze | `manifest.txt` |
| Environment/tool versions | `versions.txt` |
