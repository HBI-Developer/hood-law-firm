# Hood Law Firm — Baseline Audit Summary

Date: 2026-12-09 · Baseline `hood-law-firm-old` `bb85b21` (frozen) · Target `hood-law-firm`
Reports: [TECHNICAL-AUDIT.md](TECHNICAL-AUDIT.md) · [BASELINE-COMPARISON.md](BASELINE-COMPARISON.md) · [supply-chain-audit/REPORT.md](supply-chain-audit/REPORT.md) · [e2e/AUDIT.md](e2e/AUDIT.md)

## Final status

| Gate | Baseline | Target (reference) | Status |
|---|---:|---:|---|
| Typecheck | PASS | PASS | parity |
| Build | PASS | PASS | parity |
| Start script | **FAIL** | PASS | gap |
| Docker build | **FAIL** | PASS | gap |
| Biome | **247** | 0 | gap |
| Knip | **12** | 0 | gap |
| jscpd | **18 clones / 257 lines** | 0 / 0 | gap |
| Unit tests | **0** | 347 | gap |
| Coverage gate | none | per-file 100% | gap |
| Mutation | not run | threshold met | gap |
| E2E core | **42 passed / 50 failed** (ported 4-project matrix) | 320 passed / 6 skipped | gap |
| axe scans clean | **0 / 40** | 36 / 36 | gap |
| Scrollable diagnostics | **0 / 72** | 90 / 90 | gap |
| Lighthouse desktop perf | **75–94** | 96–100 | gap |
| Lighthouse a11y | **80–92** | 100 | gap |
| Lighthouse SEO | **92** | 100 | gap |
| Desktop CLS | **0.094–0.480** | 0.000–0.004 | gap |
| ZAP high/critical | 0 (full scan) | 0 | parity |
| SonarQube issues | **25** | 0 | gap |
| CodeQL findings | 0 | 0 | parity |
| Semgrep / Snyk Code | 0 / 0 | 0 / triaged | parity |
| Prod advisories | **2C / 37H / 26M / 6L** | 0 | gap |
| SBOM | 556 (local only) | 885 (CI) | gap |
| CI | none | GitHub Actions | gap |
| Monkey fuzz | 4/4 passed | 18 passed / 8 skipped | parity of outcome |

## Optimization verdict

The target is a real modernization, not a cosmetic refactor: **0 → 347 unit tests**, **247 → 0 lint diagnostics**, **71 → 0 production advisories**, **0/40 → 36/36 clean axe scans**, and **75–94 → 96–100 Lighthouse performance**. Cost: +25 dev packages, +30 scripts, and four major-version migrations.

Full delta and per-dimension classification: [BASELINE-COMPARISON.md](BASELINE-COMPARISON.md).

## Top baseline findings

1. **HIGH** — document cannot scroll at any viewport (72/72 diagnostics) from inline `overflowY:hidden`.
2. **HIGH** — 0/40 axe scans clean; critical `button-name` on every page, 124 contrast nodes.
3. **HIGH** — `pnpm start` and `docker build` both fail.
4. **HIGH** — email HTML injection, fail-open reCAPTCHA, no rate limiting (static).
5. **CRITICAL** (supply chain) — React Router 7.12, cross-spawn, proxy-addr advisory ranges.
6. **MEDIUM** — no headers/CSP, insecure cookie, SSR store singleton, no DB migrations.
7. **Quality/security scans** — SonarQube 25 open issues (18 major bugs, mostly floating promises; 1 Docker root vulnerability), CodeQL 0, Semgrep 0, Snyk Code 0, ZAP full scan 0 high/critical.

## Evidence index

| Artifact | File |
|---|---|
| Frozen baseline manifest | `manifest.txt` |
| Environment/tool versions | `versions.txt` |
| Build / typecheck / start / Docker | `build.txt`, `typecheck.txt`, `start.txt`, `docker-build.txt` |
| Lint / Knip / jscpd / unit | `lint.txt`, `knip.txt`, `jscpd.txt`, `test.txt` |
| Semgrep / Snyk | `semgrep.txt`, `snyk-deps.json`, `snyk-code.json` |
| Sonar / CodeQL (blocked) | `sonar-report.txt`, `codeql.txt` |
| Playwright / axe / visual / monkey | `e2e/results.json`, `e2e/axe/`, `e2e/visual/`, `e2e/monkey-results.json` |
| Lighthouse | `e2e/lighthouse*/`, `e2e/perf-results.json` |
| ZAP | `e2e/security/` |
| Supply chain | `supply-chain-audit/REPORT.md`, `supply-chain-audit/raw/` |

## Recorded gaps

- Manual supply-chain review of the 92-package queue is incomplete.
- WebKit/Safari real engine was not tested on this host.
- Email-injection findings are static (no mail was sent).
- CodeQL required a temporary patched copy of the query packs under `/tmp` (the installed packs contain JSONC that this CLI cannot parse); no system files were modified. See `codeql.txt`.
