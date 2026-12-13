# Phase 6 — Re-verification & sign-off (baseline, report-only)

Date: 2026-12-09
Constraint: report-only. No dependency, source, or config changes were made to the baseline.

## Verification status

| Check | Result |
|---|---|
| Frozen install reproduces | PASS — `pnpm install --frozen-lockfile`, exit 0 |
| Lockfile drift | PASS — 0 |
| Installed-not-in-lockfile | PASS — 0 |
| Non-registry resolutions | PASS — 0 |
| Integrity hashes | PASS — 556/556 |
| SBOM generated | PASS — 556 components (CycloneDX 1.6) |
| Typecheck | PASS — `pnpm typecheck`, exit 0 |
| Production build | PASS — `pnpm build`, exit 0 (chunk-size warning) |
| Production start script | **FAIL** — `pnpm start` points at `build/server/index.js`, which does not exist; `react-router-serve build/server/server-build.js` works |
| Prod dependency advisories | **FAIL** — 2 critical / 37 high / 26 moderate / 6 low |
| Manual package review | **INCOMPLETE** — 92-package queue |
| CI / Dependabot / audit gate | **ABSENT** |
| Docker build | **EXPECTED FAIL** — `npm ci` without `package-lock.json` |
| SonarQube | **DONE** — 25 open issues (18 major bugs, 3 major smells, 3 minor smells, 1 minor vulnerability) |
| CodeQL | **DONE** — 0 findings (85/85 source files; patched temp query pack, see `codeql.txt`) |

## Sign-off checklist

- [ ] Owner accepts the report-only scope and the recorded gaps (manual review, Sonar, CodeQL, WebKit).
- [ ] Owner decides whether the advisory baseline (F-01…F-05) triggers an emergency dependency update outside this audit.
- [ ] Manual package review completed or explicitly deferred.
- [ ] SBOM stored in the repository or CI artifact.
- [ ] Final reports placed in `hood-law-firm-reports/` (done: SUMMARY.md, TECHNICAL-AUDIT.md, BASELINE-COMPARISON.md).
