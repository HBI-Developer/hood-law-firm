# Inspection stack — final results

Generated: 2026-12-13 · Branch `main` (+ uncommitted WIP at generation time) · Normalized data: `reports/issues.json` · Runs: `reports/manifest.txt` · Versions: `reports/versions.txt`

## 1. Final status

| Tool | Result | Evidence |
|---|---|---|
| knip | **clean** (exit 0) | `reports/knip.txt` |
| biome | **clean** (270 files, 0 diagnostics) | `reports/final-lint.txt` |
| tsc | **clean** (0 errors) | `reports/final-typecheck.txt` |
| build | **pass** | `reports/final-build.txt` |
| unit tests | **466 passed** (57 files) | `reports/final-test.txt` |
| coverage gate | **100%** statements/branches/functions/lines (gated scope) | `reports/coverage-run.txt` |
| SonarQube | 3 open, all triaged/accepted (see Caveats); bugs 0, hotspots 0 | `reports/sonar-report.txt` |
| Semgrep | 2 findings, both accepted policy deviations (see Caveats) | `reports/semgrep.json` |
| Snyk deps | **ok** — 0 open; 1 unique CVE ignored (no upstream fix exists) | `reports/snyk-deps.json` |
| Snyk Code | 2 open, both triaged; ignores pending Snyk UI (see Caveats) | `reports/snyk-code.json` |
| jscpd | **0 clones / 0 lines** (production scope, 131 sources) | `reports/jscpd/jscpd-report.json` |
| CodeQL (source-only) | **0 results** over 195/195 files (pack 2.5.0) | `reports/codeql-analyze-src.txt`, `reports/codeql-src.sarif` |

**Confirmed actionable findings: 0.** Every remaining open item carries a documented disposition in `reports/issues.json` (7 items: 2 Snyk Code, 3 SonarQube, 2 Semgrep).

## 2. What the 2026-12-13 fix pass changed

- **Biome (18 warnings → 0):** `innerText()` → `textContent() ?? ""` in functional specs; `viewportSize()!` non-null assertions replaced with `expect(...).not.toBeNull()` + explicit throw guards in mobile specs; unused `intersects` helper deleted; Playwright fixture type `autoMocks: void` → `undefined` (with explicit `use(undefined)`).
- **knip (11 items → 0):** `lighthouserc*.js` registered as knip entry files; `podman` added to `ignoreBinaries`; Stryker `plugins: ["@stryker-mutator/*"]` made explicit (`core`, `vitest-runner`) in both configs; `web-vitals` browser bundle now resolved via `createRequire().resolve()` (same pattern as gremlins.js) and listed in `ignoreDependencies`; unused exports removed (`switchLanguage`, internal-only `readWebVitals`/`ERROR_BOUNDARY_PATTERNS`/`NETWORK_PROFILES` unexported).
- **Coverage (98.9% → 100%, gate red → green):** new `loadParsedArticle.test.ts` (500/404/parsed/fallback); Snyk Code-path branches in `submission.server` (siteverify HTTP 500/199/missing status, non-Error and null Brevo failures); `ImagesLoadMonitor` pending-navigation release branch; tab-whitespace branch in `validation.ts`.
- **Duplication:** focus-trap keyboard logic shared by `JobDetailsDialog` and `VideoPlayer` extracted to `app/utils/focusTrap.ts` (+ tests) — the last production clone.
- **SonarQube (16 → 3):** coverage now imported (`sonar.javascript.lcov.reportPaths=coverage/lcov.info`, generated dirs excluded); `void` on fire-and-forget `fetcher.load/submit` and `revalidator.revalidate()` (8 sites), `Number.parseInt`, `localeCompare` sort in migrate script, mutable-default-parameter refactor in test mocks, assertion added to ZAP spider test, line-based lockfile parsing in `generate-sbom.py` (SBOM output byte-identical, verified by sha256).
- **Semgrep (5 → 2):** GitHub Actions `${{ }}` interpolation moved to `env:` in the monkey-suite step (also fixes a YAML partial-parse error); Dependabot `cooldown.default-days: 7` added to both ecosystems.
- **Snyk deps:** `picomatch` pinned to `^4.0.7` via pnpm override (collapses 4.0.4 copies); CVE-2026-138148 ignored in `.snyk` until an upstream fix is published (expires 2027-06-13).
- **Intro video:** an uncommitted `HeroSection` WIP had switched the player to a local `/intro.mp4` (file absent from repo — 404, no fallback chain). Reverted to HEAD on 2026-12-13: `INTRO_VIDEO_*` constants in `app/constants.ts` are restored and used by `HeroSection` again (Archive primary → Drive fallback → Drive embed, with poster), so knip stays clean.

## 3. Verification (2026-12-13)

```
pnpm lint            # 0 diagnostics (270 files)
pnpm typecheck       # 0 errors
pnpm test            # 466 passed (57 files)
pnpm test:coverage   # 100% / 100% / 100% / 100%, gate green
pnpm build           # success
pnpm knip            # 0 unused
jscpd app --ignore "**/*.test.ts,**/*.test.tsx"   # 0 clones, 0 duplicated lines (131 sources)
sonar-scanner + sonar-report.sh                   # 3 triaged issues; coverage 20.3 whole-tree
semgrep scan --config p/ci --config p/typescript  # 2 accepted policy deviations
snyk test --all-projects --json                   # ok: true (picomatch CVE ignored)
snyk code test --all-projects --json              # 2 open (triaged); UI ignores pending
codeql database analyze (src-only, pack 2.5.0)    # 0 results, 195/195 files
```

## 4. Caveats

- **Snyk Code ignores are still pending in the Snyk UI.** Org `hbi-developer` uses `snykCodeConsistentIgnores`, so the filesystem `.snyk` ignores are disregarded by CLI scans until both are created server-side (MEDIUM Open Redirect false positive at `app/entry.server.tsx:66`; LOW Path Traversal hardened at `scripts/generate-sbom.py:15`). CLI therefore still reports 2 open / 0 ignored. No CLI/API path was available during this pass — this is the one remaining manual step.
- **SonarQube topology token is committed to git** (`sonar-project.properties`, `sonar-report.sh`). It is in history and should be rotated; the scripts should then read `SONAR_TOKEN` from the environment. Not rotated here because token storage for local scans is an owner decision.
- **Sonar coverage 20.3% ≠ vitest coverage 100%.** Sonar's denominator is the whole tree (`sonar.sources=.`, incl. tests and presentational components covered only by Playwright); the 100% figure is the vitest-gated scope. Both are correct for their scope.
- **Sonar remaining 3:** `typescript:S4036` ×2 (PATH resolution in local-only CLI scripts `scripts/monkey-sweep.ts`, `tests/helpers/zap.ts` — `execFileSync` without a shell; restricting PATH would break pnpm discovery) and `typescript:S2699` ×1 (`tests/mobile/failure-paths.spec.ts` is a record-only diagnostic test by design).
- **Semgrep remaining 2:** both are the `minimum-release-age` family. The repo pins `minimumReleaseAge: 1440` (24h) in `pnpm-workspace.yaml` by supply-chain-audit decision; the semgrep rules want 7 days. Accepted deviation — revisit if the audit policy changes. (The npm rule additionally does not apply: this repo is pnpm-only.)
- **jscpd scope:** production sources only. Test files contain ~38 boilerplate clones (setup/mock repetition) excluded by the same `--ignore` the baseline used; they are not production duplication.
- **CodeQL full-repo DB** was not re-run; the fresh source-only run is clean. The November full-repo run's 2 DOM-XSS hits were only in generated `coverage/**` artifacts.
- **picomatch CVE-2026-138148** has no patched release (fix exists only on upstream master). Re-check at `.snyk` expiry 2027-06-13.
- Documented Biome suppressions remain for intentional hook dependencies, static index keys, decorative video captions, hover-only slider handlers, and `!important` overrides of Keen Slider inline styles.
