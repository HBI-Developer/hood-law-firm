# Phase 3 — Dependency code review (baseline)

Status: **PARTIAL** — automated pass complete, manual verdicts pending.
Date: 2026-12-09

## What was done

- Full lockfile parse and installed-tree reconciliation (556 lockfile entries, 431 installed, 0 drift).
- Risky-primitive scan of every live package (`raw/scan-live.json`).
- Refined queue with line context and production-closure flags (`raw/review-queue.json`, 92 packages).

## Results

| Metric | Value |
|---|---|
| Live packages scanned | 431 |
| Packages with at least one hit | 174 |
| Total hits | 687 |
| Review queue | 92 packages |

Hit kinds: `sensitive_paths` 238 · `child_process` 227 · `dynamic_require_import` 106 · `network` 59 · `eval` 33 · `obfuscation_blob` 12 · `shell` 8 · `vm_codegen` 4.

## What is missing

Per-package manual verdicts (`CLEAR / SUSPICIOUS-by-design / QUARANTINE`) with evidence lines, following the target's Appendix-A record format. Until those exist, no package should be described as CLEAR.

## Suggested continuation

1. Process the queue in batches: direct production deps first, then packages with `network`/`child_process`/`eval` hits, then the remainder.
2. For each: read the hit in context, trace reachability from install/exported API, record verdict + evidence.
3. Cross-check installed code against lockfile integrity.
4. Reconcile advisory status against `pnpm audit` / Snyk at the same date.
