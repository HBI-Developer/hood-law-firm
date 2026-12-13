# Phase 6 — Report & re-verification (2026-12-06)

Baseline HEAD `c6e20aadf813c9a4a78d2f65de1c8a6c1a6ce664` · tree: post-remediation
clean-room install · audit mode: online exception (this phase only, per plan)

## 6.2 Re-verification (Phases 1–5 re-checked after remediation)

| Check | Result | Evidence |
|---|---|---|
| P1 inventory re-run | PASS — 885 lockfile/snapshots, integrity_missing=0, nonregistry=0, drift=0, installed=713, installed_not_in_lock=0, orphans=0 | `inventory.py` re-run 2026-12-06; `phase3/rerun-2026-12-06.txt` |
| P2 install scripts | PASS — `ignore-scripts=true` + allowlist; clean-room install `pendingBuilds=[]`; esbuild/better-sqlite3 verified working script-free | `.npmrc`, `pnpm-workspace.yaml`, REPORT remediation § |
| P3 full review | PASS — 885/885 records, 809 CLEAR / 76 SUSPICIOUS-by-design / 0 QUARANTINE; SBOM hash cross-check 0 mismatches | `phase3/records.jsonl`, `phase3/README.md` exit |
| **Online `pnpm audit --prod`** | **PASS — 0 advisories (info/low/moderate/high/critical all 0), exit 0** | `phase6/audit-prod.json` (165 prod deps counted) |
| Online `pnpm audit` (full) | **13 advisories, all dev/build closure — see F-12**: 4 high, 8 moderate, 1 low | `phase6/audit-full.json` |

Note: refine.py name-based prod-closure flags `source-map-js@1.2.1` prod, but
pnpm's own prod-graph audit reports no prod advisories — pnpm result is
authoritative for the prod graph (source-map-js copy is via vite devDep).

## 4.x Config re-check (post-remediation)

- **4.1 GitHub Actions** PASS: every `uses:` SHA-pinned (`.github/workflows/test.yml:20-22,33,49-57,64`), top-level `permissions: contents: read` (:11-12), no `pull_request_target`, `--frozen-lockfile` everywhere (:26,55), setup-node `cache: pnpm` (lockfile-keyed), Stryker cache keyed on `hashFiles(...pnpm-lock.yaml...)` (:60). Audit step now **blocking** at high (:28-29, F-05), CycloneDX SBOM step (:30-31, F-07). No secrets referenced in workflow.
- **4.2 Dockerfile** PASS: all stages digest-pinned (`node:24-alpine@sha256:c20202e3…`), prod-deps stage manifests-only + `--prod`, final stage copies only manifests/prod `node_modules`/`build`/db, `USER app` non-root, compilers only in discarded stages. F-04 effective: `.dockerignore` excludes `.env`+`.git`, so `COPY . /app` dev/build stages carry no secrets.
- **4.3 Registry hardening** PASS: `.npmrc` committed-in-worktree (registry pin, `strict-ssl=true`, `ignore-scripts=true`); `onlyBuiltDependencies`+`allowBuilds` = better-sqlite3/esbuild. `minimumReleaseAge` not set — pnpm 12 default policy verification passed online (2026-12-06); consider explicit pin if policy changes desired.
- **4.4 Secrets** PASS: `.env` gitignored (`git check-ignore .env` ✓) and placeholder-only (mirrors `.env.example`, all values empty); `.env.example` contains no real secrets; no CI secrets in workflows; real values only in `hood-law-firm.env.bak` (0600, outside repo).
- **4.5 Netlify** PASS with one verify-item: `pnpm run build`, `NODE_VERSION=24`, publish `build/client`, security headers, no secrets/install overrides in `netlify.toml`. **Verify in Netlify UI** that install uses pnpm with frozen lockfile (not settable from this repo alone).

## 5.x Exposure & controls

- **5.1 SBOM** PASS: `scripts/generate-sbom.py` fresh run = 885 components, 0 diff vs audit SBOM. CI uploads `sbom.cdx.json` every run.
- **5.2 Licenses** PASS: project Apache-2.0 (`LICENSE`). Installed tally: MIT 564, Apache-2.0 53, ISC 44, BSD-3 18, BSD-2 9, BlueOak 7, MPL-2.0 5 (file-level weak copyleft), CC-BY-4.0 2, assorted permissive; **no GPL**; 1 no-license (`@getbrevo/brevo`, F-08).
- **5.3 Remediation** — see register below.
- **5.4 Continuous controls** PARTIAL: Dependabot weekly (npm+actions) configured in `.github/dependabot.yml` **but untracked — must commit to take effect**. CI audit (blocking, prod/high) + SBOM per run ✓. Lockfile-diff review + quarterly re-audit + offline advisory sync: documented here as policy, owner = maintainer.

## 6.1 Findings register (final)

| ID | Sev | Finding | Status | Owner action |
|---|---|---|---|---|
| F-01 | MEDIUM | Stale installed tree vs lockfile | **FIXED** clean-room reinstall, verified 0 stale/0 orphans | Commit lockfile-era tree state n/a (node_modules ignored) |
| F-02 | HIGH | Global `dangerouslyAllowAllBuilds:true` | **FIXED** removed from `config/pnpm/config.yaml` (backup kept) | Delete backup when satisfied |
| F-03 | MEDIUM | No `.npmrc` hardening | **FIXED** committed-in-worktree `.npmrc` | **Commit `.npmrc`** |
| F-04 | MEDIUM | `.env` in Docker build context | **FIXED** placeholders + `.dockerignore` | Commit `.dockerignore`; restore real `.env` locally from `hood-law-firm.env.bak` if needed |
| F-05 | MEDIUM | CI audit non-blocking | **FIXED** blocking at high | Commit `test.yml` |
| F-06 | LOW | CSP allows api.iconify.design | **FIXED** removed both directives, tests 5/5 | Commit `app/csp.server.ts` |
| F-07 | LOW | CI SBOM shallow | **FIXED** CycloneDX generator in CI | Commit `scripts/generate-sbom.py` |
| F-08 | LOW | Metadata gaps (no repo/license ×16) | ACCEPTED/track | Revisit at next re-audit |
| F-09 | MEDIUM* | `@puppeteer/browsers` bisect fetch→exec (*dev-only) | ACCEPTED — never invoke `bisect` | Standing rule |
| F-10 | MEDIUM* | `sentry@0.50.0` CLI/MCP surface (*dev-only) | ACCEPTED — not invoked | Prune lighthouse tree if unused |
| F-11 | LOW | knip `--fix` formatly npx fallback (*dev-only) | ACCEPTED — repo knip has no `--fix` | Standing rule |
| **F-12** | **HIGH (dev)** | **Full audit: 13 dev-closure advisories** — browserslist@4.28.4 ×2 high (fix ≥4.28.7), source-map-js@1.2.1 high (≥1.2.2), cross-spawn@7.1.0 high Windows cmd-injection (≥7.1.1, win-only), qs@6.15.1 ×4 moderate, baseline-browser-mapping@2.10.40 moderate (≥2.11.0), minimatch@10.2.6 ×2 moderate + @11.0.9 low, glob@7.2.3 moderate. **Prod graph: 0.** | **FIXED 2026-12-06 (same-major overrides)** — browserslist/source-map-js/cross-spawn/qs/baseline-browser-mapping + minimatch@11 patch overridden; re-audit: **0 high, 0 low**; remaining moderate = minimatch@10.2.6 ×2 + glob@7.2.3 (major-bump fixes, ACCEPTED dev-only). Tests 203/203 + typecheck + build pass; inventory clean (883 pkgs, 0 stale after prune). Phase 3 records for changed pkgs superseded by version bump | Revisit minimatch/glob majors only if consumers migrate |

Accepted-risk watch items (from Phase 3, none in repo runtime/scripts):
puppeteer bisect (F-09), lighthouse vendored HTTP content-shell script
(unreachable — do not invoke), loose-envify env-inlining (not run by Vite),
chrome-launcher homedir shell-string (operator machine), browserslist
`dangerousExtend` env, operator-env native overrides
(`NAPI_RS_NATIVE_LIBRARY_PATH`, `PLAYWRIGHT_DOWNLOAD_HOST`, `BIOME_BINARY`,
`ESBUILD_BINARY_PATH`) — keep CI/prod env clean of these.

## 6.3 Sign-off checklist

- [x] Phases 0–3 exit criteria met with evidence (885/885 records, 0 quarantine)
- [x] Remediation F-01…F-07 applied + verified; F-08…F-11 accepted/documented
- [x] Online prod audit baseline recorded: **0 advisories**
- [x] SBOM regenerated + CI-wired; licenses inventoried (no GPL)
- [ ] **Owner: commit** `.npmrc`, `.dockerignore`, `.github/workflows/test.yml`, `app/csp.server.ts`, `scripts/generate-sbom.py`, `.github/dependabot.yml` (+ pre-existing WIP)
- [x] **F-12 same-major fixes applied** (2026-12-06): overrides in `pnpm-workspace.yaml`, lockfile updated (885→883 pkgs), audit now 0 high/0 low; remaining minimatch@10.2.6/glob@7.2.3 majors accepted dev-only
- [x] **`minimumReleaseAge: 1440` pinned** in `pnpm-workspace.yaml` (pnpm 12 ignores it in `.npmrc`; verified `pnpm config get` → 1440, frozen install passes)
- [ ] **Owner: verify Netlify UI** install command = pnpm frozen lockfile
- [ ] **Owner: local `.env`** — restore real values if local Brevo/reCAPTCHA/ZAP needed (`cp hood-law-firm.env.bak .env`)
- [ ] **Owner: cleanup** backups when satisfied (`../hood-law-firm-node_modules-backup-20261206`, `config/pnpm/config.yaml.audit-bak`, `hood-law-firm.env.bak`)
- [ ] **Owner: sign** — maintainer signature/date: ______________________

Next re-audit: quarterly, or on lockfile major change / F-12 upgrade (re-run
`inventory.py` + `pnpm audit` + queue spot-checks; full Phase 3 only if
risk-queue surface changes materially).
