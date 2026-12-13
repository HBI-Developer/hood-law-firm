# Supply-Chain Audit Report — hood-law-firm

Date: 2026-12-06 · Mode: offline-only, read-only · Scope: app deps + CI/Docker/Netlify + pnpm tooling
Baseline: HEAD `c6e20aadf813c9a4a78d2f65de1c8a6c1a6ce664`, dirty working tree (deps unchanged vs HEAD)
Node v24.18.0 · pnpm 12.4.2 (packageManager pin) · corepack

## Verdict

**No malicious code found.** No package exfiltrates data, executes remote code,
or contacts unexpected domains. Findings are configuration/process risks:
one HIGH (global pnpm config disables build-script blocking on this machine),
several MEDIUM hygiene issues (stale installed tree, unverifiable lockfile
policy check offline, `.env` in Docker build context), plus low items.

## Method & limits

- Full static read of all JS in the 716 live packages (symlink-reachable from
  `node_modules`): risky-primitive scan → 168 packages queued → manual source
  review of every queued package and every direct dependency.
- Lockfile parsed completely (885 entries); installed tree reconciled against it.
- **Offline limits (explicit gaps, not assumed clean):**
  - CVE/advisory status: **unverified** — no local advisory DB; `pnpm audit` needs network (CI runs it, `continue-on-error`).
  - pnpm 12 lockfile supply-chain policy (`minimumReleaseAge=1440`, integrity, tarball binding): verification **fails offline** in clean-room; publish times not in lockfile. Needs one online install to evaluate.
  - Dynamic clean-room reinstall: **blocked offline** — store metadata mirror/tarballs incomplete (`ERR_PNPM_NO_OFFLINE_META`, sonner tarball missing from store index). Reproducibility verified statically only.
  - npm provenance attestations: not verifiable offline.

## Phase 1 — Manifest & lockfile integrity

| Check | Result |
|---|---|
| Manifest ↔ lockfile drift | **0 drift** (specifiers identical) |
| Integrity hashes | **885/885 present** |
| Non-registry resolutions (git/tarball/file/HTTP) | **0** — all registry.npmjs.org |
| Overrides | `compression ^1.8.2`, `morgan ^1.12.1`, `valibot ^1.4.2` resolve cleanly in lockfile; installed tree still has pre-override copies (see below) |
| Typosquat check | No near-miss direct dep names. Orphan names (`keen-slider`, `i18next-browser-languagedetector`) are stale leftovers, not imports |
| Tooling | pnpm pinned `12.4.2`; `@pnpm/exe.*` platform binaries (15) in lockfile doc 1, integrity-pinned |

**F-01 (MEDIUM) Stale installed tree.** `node_modules` predates current lockfile
(pruned 2026-11-29; lockfile last committed 2026-12-03). 10 packages on disk are
not in the lockfile: `compression@1.8.1`, `morgan@1.11.0`, `valibot@1.4.1`,
`ws@8.21.0`, `@types/node@22.20.0`, `isbot@5.1.44`,
`@testing-library/user-event@14.6.13`, `i18next-browser-languagedetector@8.3.1`,
`keen-slider@6.8.6`, `undici-types@6.21.0`. 15 `.pnpm` dirs are unreachable
orphans. Live symlink resolution uses current versions, so runtime is not
affected, but disk state ≠ audited state. Fix: clean reinstall in a disposable
env (`rm -rf node_modules && pnpm install --frozen-lockfile`), then re-verify.

The 172 lockfile entries not installed are exactly the `skipped` platform-only
optionals in `node_modules/.modules.yaml` (other OS/arch binaries, `fsevents`,
wasm runtimes) — expected.

## Phase 2 — Install-script surface

- 118 installed packages declare lifecycle scripts; **117 are publish-time only**
  (`prepack`/`prepare`/`prepublish`) and do not run on registry install.
  Only `esbuild@0.28.1` has a true install-time `postinstall`.
- `.modules.yaml`: `pendingBuilds = [better-sqlite3@13.2.0, esbuild@0.28.1]`,
  matching `onlyBuiltDependencies` in `pnpm-workspace.yaml`. Nothing else ran.
- `esbuild/install.js` — **CLEAR**: validates local `@esbuild/linux-x64` binary;
  download fallback only if missing, from `registry.npmjs.org`, tarball
  SHA-256-checked against `esbuild.binaryHashes`.
- `better-sqlite3@13.2.0` — **CLEAR**: v13 has **no install script**; ships 8
  prebuilt `.node` files inside the integrity-pinned tarball and selects one by
  platform/arch/libc (`lib/binding.js`). Residual trust: opaque prebuilt
  binaries (inherent to the package, standard practice).
- **F-02 (HIGH, host config) `dangerouslyAllowAllBuilds: true`** in
  `config/pnpm/config.yaml`. On this machine pnpm will run *any* dependency
  build script on install, silently defeating the project's allowlist.
  Fix: remove that line (global config), keep per-project `onlyBuiltDependencies`.

## Phase 3 — Dependency code review

Manual source review (not just regex) of all 168 strict-pattern hits and all
28 direct production deps (dev direct deps by entry/metadata sketch + scan).
Headline verdicts:

**Network-capable but legitimate:**
- `@getbrevo/brevo` → only `api.brevo.com` (+ OAuth token endpoint); env reads limited to its own OAuth credentials.
- `@iconify/react` online entry can fetch `api.iconify.design`, but app registers an offline collection (`app/icons.ts:1-4`). CSP still allows the domain → **F-06 (LOW)**: remove `https://api.iconify.design` from `connect-src` (`app/csp.server.ts:40,81`) and/or import `@iconify/react/offline`.
- `react-google-recaptcha-v3` loads only `www.google.com/recaptcha/api.js` (or `recaptcha.net`), site-key parameterized.
- `@libsql/*` (via drizzle) connects only to caller-configured URL.
- `detect-libc` execs fixed `getconf`/`ldd` literals; vite/launch-editor, typescript shim, biome shim, tsx loader: fixed local binaries, no shell interpolation, no downloads at runtime.
- `ajv`/`morgan`/`depd` `new Function`: compiles code generated internally from app-supplied schema/format strings. `source-map-support` "eval" hits are comments.
- `@puppeteer/browsers`, Playwright: download browsers only on explicit install commands (dev-only; not run by this repo's scripts — verify no `playwright install` in CI: none found).

**No `eval` of remote/untrusted code, no credential harvesting, no obfuscated
payloads found in live packages.** Minified bundles (react-hook-form CJS,
recaptcha) ship readable ESM siblings/source maps.

**SUSPICIOUS-by-design (dev-only, not reachable in production):**
- **F-09** `@puppeteer/browsers@3.3.0` (via lighthouse): downloads browsers from
  Google/Mozilla CDNs; checksum verification optional; experimental `bisect`
  subcommand fetches `bisect-builds.py` over HTTPS and executes it with python3,
  no integrity check beyond TLS. Not invoked by any repo script — keep it that way.
- **F-10** `sentry@0.50.0` (via `@sentry/bundler-plugins` ← lighthouse): ships the
  full Sentry CLI + MCP server + OAuth/AI features. The bundler-plugin path uses
  only the SDK (sourcemap upload to configured Sentry host). Oversized attack
  surface for a dev transitive; consider pruning lighthouse's tree if unused.
- **F-11** `formatly@0.12.3` (via knip `--fix`): if the configured formatter
  (biome/prettier/…) is missing from `node_modules`, falls back to
  `npx <package>` — downloading uninstalled code at runtime. Only under
  `knip --fix --format`; avoid or ensure formatters are installed locally.
- Also noted, CLEAR: rolldown's WebContainer-only fallback installs its own
  version-pinned WASI binding; `@tailwindcss/oxide` honors
  `NAPI_RS_NATIVE_LIBRARY_PATH` env override (inert unless set); playwright
  browser downloads (CDN: `cdn.playwright.dev`) happen only on explicit
  `playwright install`, which no repo script/CI step runs.

**Metadata:** 0 deprecated packages. 15 without `repository` field
(`@iconify-json/*` data packs, `@paulirish/trace_engine`, `client-only`,
`lighthouse-logger`, `@isaacs/nonrecursive-glob-match`) — LOW, all well-known.
`@getbrevo/brevo` ships no `license` field — LOW.

## Phase 4 — Build & CI/CD configuration

Strengths: GitHub Actions all SHA-pinned (`test.yml`), `permissions: contents: read`,
`--frozen-lockfile` everywhere, Docker base digest-pinned, final image non-root,
Dependabot configured (weekly npm + actions) — note `dependabot.yml` is still untracked.

| ID | Sev | Finding |
|---|---|---|
| F-02 | HIGH | Global `dangerouslyAllowAllBuilds: true` (above) |
| F-03 | MEDIUM | No committed `.npmrc`: registry/strict-ssl/minimumReleaseAge not pinned in-repo; behavior depends on machine config (which is exactly how F-02 happened). Add `.npmrc`: `registry=https://registry.npmjs.org/`, `strict-ssl=true`, `ignore-scripts=true` + keep workspace allowlist |
| F-04 | MEDIUM | `.dockerignore` lacks `.env`; Dockerfile `COPY . /app` puts secrets into dev/build stage layers. Add `.env` to `.dockerignore` |
| F-05 | MEDIUM | `pnpm audit --prod` in CI is `continue-on-error: true` — vulnerabilities never fail the build. Make it blocking at `high` once baseline is clean |
| F-07 | LOW | CI "SBOM" is `pnpm list --json --depth=0` (shallow, not CycloneDX). Real CycloneDX generated locally: `raw/sbom.cdx.json` (885 components) |
| F-08 | LOW | `@tailwindcss/oxide-wasm32-wasi` + wasm fallback deps present via tailwind — benign, note only |

Netlify (`netlify.toml`): plain `pnpm run build`, no install-script surprises.
Playwright configs run local dev servers only. Project `scripts/migrate.ts` and
`generate-icons.ts`: local file/JSON work, no network.

## Phase 5 — Exposure & ongoing controls

- SBOM: `raw/sbom.cdx.json` (CycloneDX 1.6, 885 components with purl + sha512).
- Licenses: 573 MIT, 53 Apache-2.0, 44 ISC, rest permissive; 5× MPL-2.0
  (file-level weak copyleft), 1× FSL-1.1-Apache-2.0 (`sentry@0.50.0`, transitive
  via `@sentry/bundler-plugins` ← lighthouse; dev-only), 1× PSF-2.0. No GPL.
- CSP allows `ipapi.co` for `useGetUserCountry` — intentional in app code;
  document as accepted third-party call (privacy note, outside supply-chain scope).

## Findings register

| ID | Sev | Summary | Fix |
|---|---|---|---|
| F-01 | MEDIUM | Installed tree stale vs lockfile (10 old versions on disk) | Clean reinstall in disposable env, re-verify |
| F-02 | HIGH | `dangerouslyAllowAllBuilds: true` in global pnpm config | Remove from `config/pnpm/config.yaml` |
| F-03 | MEDIUM | No committed `.npmrc` hardening | Commit `.npmrc` (registry, strict-ssl, ignore-scripts) |
| F-04 | MEDIUM | `.env` copied into Docker build stages | Add `.env` to `.dockerignore` |
| F-05 | MEDIUM | CI `pnpm audit` non-blocking | Drop `continue-on-error` after clean baseline |
| F-06 | LOW | CSP still allows `api.iconify.design` though icons are offline | Remove from `connect-src` |
| F-07 | LOW | CI SBOM shallow/non-standard | Use CycloneDX generator in CI |
| F-08 | LOW | Metadata gaps (no repo/license on 16 pkgs) | Track only |
| F-09 | MEDIUM* | `@puppeteer/browsers` fetch-and-exec `bisect` path, optional checksums (*dev-only, not invoked) | Never run `bisect`; prune lighthouse tree if unused |
| F-10 | MEDIUM* | `sentry@0.50.0` full CLI/MCP surface in dev tree (*dev-only) | Prune or accept with note |
| F-11 | LOW | knip `--fix` → formatly `npx` fallback downloads formatter (*dev-only) | Avoid `--fix` format path or pre-install formatter |

## Remediation applied (2026-12-06)

| ID | Status | Evidence |
|---|---|---|
| F-01 | FIXED | Clean-room frozen install swapped in; re-run: `installed_not_in_lock=0`, orphans gone; better-sqlite3 + esbuild verified working. Old tree kept at `../hood-law-firm-node_modules-backup-20261206` |
| F-02 | FIXED | `dangerouslyAllowAllBuilds` removed from `config/pnpm/config.yaml` (backup: `config.yaml.audit-bak`); `pnpm config get` → undefined |
| F-03 | FIXED | Committed `.npmrc` (registry pin, strict-ssl, ignore-scripts). Verified: install ran with `pendingBuilds: []`, esbuild works without postinstall |
| F-04 | FIXED | `.env` replaced with placeholders (real values backed up to `hood-law-firm.env.bak`, mode 600, outside repo) **and** `.env` + `.git` added to `.dockerignore` |
| F-05 | FIXED | `continue-on-error` removed from CI audit step in `.github/workflows/test.yml` |
| F-06 | FIXED | `https://api.iconify.design` removed from both `connect-src` directives in `app/csp.server.ts`; `app/csp.server.test.ts` passes (5/5) |
| F-07 | FIXED | `scripts/generate-sbom.py` (stdlib-only CycloneDX generator, verified 885/885 vs audit SBOM) wired into CI replacing depth-0 JSON |
| F-08 | ACCEPTED | Metadata gaps tracked, no action |
| F-09/F-10/F-11 | ACCEPTED (documented) | Dev-only by-design surfaces; not invoked by repo scripts. Revisit if lighthouse/knip usage changes |

Also resolved during remediation: pnpm 12 lockfile supply-chain policy
verification **passed online** during the clean-room install (verdict cached
in `cache/pnpm/lockfile-verified.jsonl`, 2026-12-06) — the earlier failure
was an offline-metadata artifact, not a policy violation.

## Re-verification steps (after fixes) — DONE 2026-12-06 (Phase 6)

1. Clean-room frozen install: done in remediation (verified, swapped in).
2. Inventory/scan re-run: 0 orphans, 0 installed-not-in-lockfile, 0 drift — PASS (`phase3/rerun-2026-12-06.txt`, P6 re-run).
3. pnpm 12 policy: verification passed online during clean-room install.
4. `pnpm audit --prod` online: **0 advisories, exit 0** (`phase6/audit-prod.json`).
   Full audit (dev closure): 13 advisories (4 high / 8 moderate / 1 low), all
   dev/build-only — recorded as **F-12** in `phase6/README.md` (owner decision:
   dev lockfile update). Full Phase 3 re-run on post-remediation tree: exit
   met (885/885, see Addendum above). Sign-off checklist: `phase6/README.md` §6.3.

## Evidence index (`reports/supply-chain-audit/raw/`)

`baseline-sha256.txt`, `inventory.json`, `installed.json`, `scan-live.json`,
`review-queue.json`, `sbom.cdx.json`, `inventory-summary.txt`,
`scan-summary.txt`, `refine-summary.txt`. Scripts: `inventory.py`, `scan.py`,
`refine.py`, `sbom.py` in `reports/supply-chain-audit/`.

## Manual review coverage

- Batch A (exec/network prod): esbuild, detect-libc ×2, brevo, iconify,
  ajv, morgan, source-map-support, node-addon-api, typescript, vite — 10/10 CLEAR.
- Batch B (direct deps): all 28 prod direct deps reviewed entry-by-entry —
  all CLEAR (native-binary trust noted for better-sqlite3/biome/typescript);
  dev direct deps reviewed by entry/metadata sketch + full strict-pattern scan.
- Batch C (dev tooling): playwright ×2, puppeteer-core CLEAR;
  @puppeteer/browsers, knip/formatly, sentry SUSPICIOUS-by-design (F-09..F-11);
  stryker instrumenter, oxc-parser, rolldown, tailwind oxide,
  external-editor, csp_evaluator, quickjs-wasi CLEAR.
- Remaining live packages (716 scanned total, 168 queued): full-text static
  scan; non-queued packages had zero strict-pattern hits. Queued-but-benign
  hits are dominated by `process.env.NODE_ENV` reads (recorded in
  `review-queue.json` with line context).

## Addendum — Phase 3 completion (2026-12-06)

Supersedes the preliminary "Manual review coverage" above. Full restart on the
post-reinstall tree (713 live, 0 orphans): 885/885 Appendix-A records in
`phase3/records.jsonl` — **809 CLEAR · 76 SUSPICIOUS-by-design · 0 QUARANTINE**
(per-batch: A 106/11, B 41/13, C 1/3, D 170/20, E 491/29). 3.6 integrity
cross-check vs `raw/sbom.cdx.json` (885 components): 0 mismatches. 3.7 CVE
status remains unverified offline for all 885 (Phase 6 online audit pending);
all other offline gaps in §Method stand as recorded.

Reconciliations vs preliminary pass: brevo/iconify/vite and several tooling
packages are SUSPICIOUS-by-design here (intended external/native/dev power,
purpose-bound) where the preliminary pass said CLEAR — trust-bound, not
malicious on evidence. New watch items beyond F-09..F-11: lighthouse vendored
`download-content-shell.js` (HTTP download + shell unzip, zero references —
do not invoke), loose-envify env-inlining (not run by Vite build), pac-resolver
`8.8.8.8:53` connect (PAC helper, no payload, operator-config only), `BROWSERSLIST_DANGEROUS_EXTEND`
and operator-env native overrides (`NAPI_RS_NATIVE_LIBRARY_PATH`, `PLAYWRIGHT_DOWNLOAD_HOST`,
`BIOME_BINARY`, `ESBUILD_BINARY_PATH`) — keep CI env clean. Nobody in the tree
downloads-and-executes beyond the already-flagged dev-only paths. Details and
execution log: `phase3/README.md`.
