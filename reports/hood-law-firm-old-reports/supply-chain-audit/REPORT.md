# Supply-Chain Audit Report — `hood-law-firm-old`

Date: 2026-12-09 · Mode: read-only on the frozen baseline, execution in a disposable copy · Scope: app dependencies, install-script surface, build/deploy config, license/SBOM exposure
Baseline: frozen tree, HEAD `bb85b21bedeebf51eab11c40786f5234661ce1ad` (2026-07-17), 114 tracked files, manifest SHA-256 `75a34be966fac70210c6ee1b262c19d674367820f30a1847a4f50715754a203a`
Environment: Node v24.18.0 · pnpm 12.4.2 · network allowed for advisory lookups

## Verdict

**Dependencies reconcile cleanly, but the advisory surface is large and the manual code review is incomplete.**

- Lockfile: **556 packages**, 556/556 integrity hashes, **0 non-registry resolutions**, **0 drift** against the manifest.
- Installed tree: **431** packages; the 125 lockfile-only entries are platform-skipped optionals (sample verified: other-OS `@esbuild/*`, `fsevents`-style binaries). **0 installed-not-in-lockfile**.
- SBOM: CycloneDX 1.6, **556 components**.
- Install-script surface: **76** packages declare lifecycle scripts; the workspace allowlist permits only `better-sqlite3` and `esbuild`.
- Advisories (prod closure): **71 advisories → 2 critical, 37 high, 26 moderate, 6 low** (`pnpm audit --prod`). Snyk deduplicates to **84 unique issues (6 critical, 37 high, 37 medium, 4 low)** across 191 vulnerable paths.
- Code review: automated risky-primitive scan covered all **431** live packages; **174 packages / 687 hits** were queued for manual review (`review-queue.json`, 92 packages after refinement). **No manual verdicts were recorded in this session** — this is an explicit gap, not a clearance.
- No package was quarantined on available evidence.

## Method & limits

- Lockfile parsed completely; installed tree reconciled against it (`inventory.json`).
- Every live package's JS/TS scanned for risky primitives, remote domains, obfuscation (`scan-live.json`).
- Direct + queued packages ranked for manual review (`review-queue.json`); the target project's per-package record methodology (`records.jsonl`, Appendix A) is the template.
- Advisory matching online: `pnpm audit` (npm advisory DB) and Snyk CLI.
- **Limits:** npm provenance attestations were not verified; maintainer-account history was not checked; manual source review of the 92 queued packages was not completed in this session. These are gaps, not assumptions of cleanliness.

## Phase 1 — Manifest & lockfile integrity

| Check | Result |
|---|---|
| Lockfile version | 9.0 |
| Package entries | 556 |
| Integrity hashes | 556/556 present |
| Non-registry resolutions (git/tarball/file/http) | 0 |
| Manifest ↔ lockfile drift | 0 |
| Installed not in lockfile | 0 |
| Lockfile not installed | 125 (platform-skipped optionals) |
| Overrides | none |
| Deprecated packages | 0 |

## Phase 2 — Install-script surface

- 76 installed packages declare lifecycle scripts; most are publish-time (`prepack`/`prepare`/`prepublish`).
- `pnpm-workspace.yaml` allowlist: `onlyBuiltDependencies: [better-sqlite3, esbuild]`.
- `better-sqlite3@12.11.1` builds its native binding through `prebuild-install` (fallback to local compile); `esbuild` validates its platform binary.
- No other package's build script was executed during the frozen install.
- Docker and Netlify do not pass `--ignore-scripts=false`; no `pnpm rebuild` beyond the allowlist.

## Phase 3 — Dependency code review

Automated scan of 431 live packages. Hit kinds:

| Kind | Hits |
|---|---:|
| sensitive_paths | 238 |
| child_process | 227 |
| dynamic_require_import | 106 |
| network | 59 |
| eval | 33 |
| obfuscation_blob | 12 |
| shell | 8 |
| vm_codegen | 4 |

Top queued packages (by hit count) are build/dev tools with expected power: `vite@7.3.6`, `esbuild@0.18/0.25/0.28`, `typescript@5.9.3`, `rollup@4.62.2`, `eslint@8.57.1`, plus runtime `react-router@7.12.0`, `@reduxjs/toolkit@2.12.0`, `axios@1.18.1`, `@iconify/react@6.0.2`, `@getbrevo/brevo@3.0.4`.

Manual verdicts: **not recorded** (gap). The scan alone cannot produce a `CLEAR` verdict for queued packages.

## Phase 4 — Build & CI/CD configuration

| Item | Result |
|---|---|
| CI workflow | **none** |
| Dependabot/Renovate | **none** |
| `.npmrc` | **missing** (registry/TLS/script policy machine-dependent) |
| Docker base | `node:20-alpine`, not digest-pinned, runs as **root** |
| Docker build | **broken**: `npm ci` with `package-lock.json` that does not exist (only `pnpm-lock.yaml`) |
| `.dockerignore` | does **not** exclude `.env` or `.git` |
| Netlify | `included_files = ["hoodbinadel"]` does not match `app/databases/hoodbinadel`; manual redirects may conflict with the Vite plugin |
| `pnpm audit` gate | none |

## Phase 5 — Exposure & ongoing controls

- **SBOM:** `raw/sbom.cdx.json` (CycloneDX 1.6, 556 components). Not committed, not generated in CI.
- **Licenses:** MIT 359 · ISC 25 · Apache-2.0 19 · BSD-3-Clause 8 · BSD-2-Clause 9 · MPL-2.0 2 · Hippocratic-2.1 2 · Python-2.0 1 · CC-BY-4.0 1 · Unlicense 1 · 0BSD 1 · others permissive. Project is Apache-2.0. Note `react-leaflet`/`leaflet` bring the Hippocratic-2.1 license (not OSI-approved) and MPL-2.0 is file-level weak copyleft.
- **Advisory tracking:** none. No lockfile-diff review policy, no quarterly re-audit.
- **Continuous controls proposed:** Dependabot/Renovate weekly, blocking `pnpm audit --prod`, SBOM artifact per build, lockfile-diff review.

## Findings register

| ID | Sev | Summary | Fix |
|---|---|---|---|
| F-01 | CRITICAL | `react-router@7.12.0` is in the vulnerable range of multiple advisories, including unauthenticated RCE via vendored turbo-stream deserialization, XSS, open redirects and DoS | Upgrade React Router (target: 8.5.3) and re-test |
| F-02 | CRITICAL | `cross-spawn@7.0.6` command injection on Windows (prod closure) | Upgrade to ≥ 7.1.1 |
| F-03 | CRITICAL | `proxy-addr@2.0.7` IP spoofing via IPv4-mapped IPv6 trust subnet (via `@react-router/serve`/Express) | Upgrade to ≥ 2.0.8 |
| F-04 | HIGH | `axios@1.18.1` (7 high advisories: ReDoS, SSRF, prototype pollution, HTTP/2 DoS) via `@getbrevo/brevo` | Upgrade Brevo/axios |
| F-05 | HIGH | `brace-expansion`, `js-yaml`, `nanoid`, `postcss`, `ws`, `source-map-js`, `body-parser`, `compression`, `follow-redirects`, `zod@4.4.3` each carry high advisories | Upgrade affected transitive trees |
| F-06 | MEDIUM | No committed `.npmrc`; install behavior depends on machine config | Commit registry pin, `strict-ssl`, `ignore-scripts` + allowlist |
| F-07 | MEDIUM | Docker build broken and runs as root; `.env` not excluded | Fix Dockerfile to pnpm, non-root, `.dockerignore` |
| F-08 | MEDIUM | No CI, no audit gate, no Dependabot | Add workflow + dependency updates |
| F-09 | MEDIUM | Manual code review incomplete (92-package queue) | Complete per-package records before sign-off |
| F-10 | LOW | No SBOM in the repo/CI | Wire CycloneDX generation |
| F-11 | LOW | `Hippocratic-2.1` and `MPL-2.0` licenses in the tree | Legal review if distribution changes |

## Remediation (report-only)

No dependency or config changes were made to the baseline. The target project already implements the corresponding fixes (`.npmrc`, Dependabot, SBOM, Docker hardening, upgraded majors).
