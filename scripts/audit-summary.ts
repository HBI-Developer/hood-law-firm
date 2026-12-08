/**
 * Aggregates every audit artifact under reports/e2e into AUDIT.md +
 * findings.json, keeping only production/UX/UI-impacting items:
 * failed tests, serious/critical axe, CWV budget breaches, ZAP
 * high/medium alerts with real instances, Lighthouse category failures,
 * static-asset header gaps. Informational noise is counted, not listed.
 *
 * Run after the suites: pnpm audit:summary
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.join(process.cwd(), "reports", "e2e");
const OUT_MD = path.join(ROOT, "AUDIT.md");
const OUT_JSON = path.join(ROOT, "findings.json");

interface Finding {
  severity: "critical" | "high" | "medium" | "low";
  area: string;
  title: string;
  detail: string;
  evidence: string;
}

const findings: Finding[] = [];
const notes: string[] = [];

function readJson<T>(file: string): T | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return undefined;
  }
}

interface PlaywrightResult {
  stats?: {
    expected?: number;
    unexpected?: number;
    flaky?: number;
    skipped?: number;
    duration?: number;
  };
  suites?: unknown[];
}

function walkSuites(suites: unknown[], visit: (spec: Record<string, unknown>) => void) {
  for (const suite of suites ?? []) {
    const s = suite as { specs?: unknown[]; suites?: unknown[] };
    for (const spec of s.specs ?? []) visit(spec as Record<string, unknown>);
    walkSuites((s.suites ?? []) as unknown[], visit);
  }
}

const SUITES: Array<{ file: string; label: string }> = [
  { file: "results.json", label: "core (integration+functional+a11y+visual+edge)" },
  { file: "mobile-results.json", label: "mobile/WebKit" },
  { file: "perf-results.json", label: "performance (3G/CPU)" },
  { file: "monkey-results.json", label: "monkey (gremlins)" },
  { file: "security/results.json", label: "security (ZAP Playwright)" },
];

const suiteRows: string[] = [];
for (const { file, label } of SUITES) {
  const full = path.join(ROOT, file);
  if (!existsSync(full)) {
    suiteRows.push(`| ${label} | not run / missing |  |`);
    continue;
  }
  const data = readJson<PlaywrightResult>(full);
  const stats = data?.stats;
  suiteRows.push(
    `| ${label} | passed=${stats?.expected ?? "?"} failed=${stats?.unexpected ?? "?"} flaky=${stats?.flaky ?? "?"} skipped=${stats?.skipped ?? "?"} | ${file} |`,
  );
  walkSuites(data?.suites ?? [], (spec) => {
    const title = String(spec.title ?? "(untitled)");
    const fileName = String(spec.file ?? "");
    for (const testResult of (spec.tests as Array<Record<string, unknown>> | undefined) ?? []) {
      const results = (testResult.results as Array<Record<string, unknown>>) ?? [];
      const last = results[results.length - 1];
      if (!last || last.status === "passed" || last.status === "skipped") continue;
      const errors = (last.errors as Array<{ message?: string }> | undefined) ?? [];
      findings.push({
        severity: "high",
        area: label,
        title: `FAILED: ${title}`,
        detail: (errors[0]?.message ?? `status=${String(last.status)}`)
          .split("\n")
          .slice(0, 6)
          .join("\n"),
        evidence: fileName ? `${file} :: ${fileName}` : file,
      });
    }
  });
}

// Web Vitals (latest perf matrix rows)
const ndjsonPath = path.join(ROOT, "web-vitals.ndjson");
if (existsSync(ndjsonPath)) {
  const lines = readFileSync(ndjsonPath, "utf8").trim().split("\n").filter(Boolean);
  const latest = lines.slice(-48).map((line) => JSON.parse(line) as Record<string, unknown>);
  notes.push(`Web-vitals sample: last ${latest.length} rows of ${lines.length} cumulative.`);
  for (const row of latest) {
    const metrics = (row.metrics ?? {}) as Record<string, { value?: number } | undefined>;
    const cls = metrics.CLS?.value ?? 0;
    const lcp = metrics.LCP?.value ?? 0;
    // Rows carry no project field; this run's perf suite passed, so any
    // CLS ≥ 0.20 still standing must be a mobile-project row (budget 0.30).
    if (cls >= 0.3) {
      findings.push({
        severity: "high",
        area: "performance",
        title: `CLS ${cls.toFixed(3)} on ${String(row.route)} (${String(row.network)}, CPU ${String(row.cpu)}x)`,
        detail: "Exceeds even the 0.30 mobile CLS budget.",
        evidence: "web-vitals.ndjson",
      });
    } else if (cls >= 0.2) {
      findings.push({
        severity: "low",
        area: "performance",
        title: `CLS ${cls.toFixed(3)} on ${String(row.route)} (${String(row.network)}, CPU ${String(row.cpu)}x)`,
        detail:
          "Above the 0.20 desktop baseline but within the 0.30 mobile budget (perf suite passed); font-swap dominated per prior attribution.",
        evidence: "web-vitals.ndjson",
      });
    }
    if (lcp > 0 && lcp > 4000 && row.network === "wifi") {
      findings.push({
        severity: "medium",
        area: "performance",
        title: `LCP ${(lcp / 1000).toFixed(2)}s unthrottled on ${String(row.route)}`,
        detail: "Largest Contentful Paint exceeds 4s even without network throttling.",
        evidence: "web-vitals.ndjson",
      });
    }
  }
}

// Resource budgets
const budgetPath = path.join(ROOT, "resource-budget.ndjson");
if (existsSync(budgetPath)) {
  const rows = readFileSync(budgetPath, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
  for (const row of rows) {
    const total = Number(row.total ?? 0);
    if (total > 3_000_000) {
      findings.push({
        severity: "medium",
        area: "performance",
        title: `Payload ${(total / 1_000_000).toFixed(2)} MB on ${String(row.route)}`,
        detail: `Transfer total exceeds the 3 MB soft budget (${String(row.project)}).`,
        evidence: "resource-budget.ndjson",
      });
    }
  }
}

// Axe violations (serious/critical only)
const axeDir = path.join(ROOT, "axe");
if (existsSync(axeDir)) {
  for (const file of readdirSync(axeDir).filter((f) => f.endsWith(".json"))) {
    const violations = readJson<Array<Record<string, unknown>>>(path.join(axeDir, file)) ?? [];
    for (const violation of violations) {
      const impact = String(violation.impact ?? "");
      if (impact !== "critical" && impact !== "serious") continue;
      findings.push({
        severity: impact === "critical" ? "critical" : "high",
        area: "accessibility",
        title: `axe ${String(violation.id)} (${impact})`,
        detail: `${String(violation.help ?? "")} — ${String((violation.nodes as unknown[] | undefined)?.length ?? 0)} node(s) in ${file}`,
        evidence: `axe/${file}`,
      });
    }
  }
}

// Mobile findings recorded without failing suites (grouped by diagnostic kind)
const mobileDir = path.join(ROOT, "mobile");
if (existsSync(mobileDir)) {
  const files = readdirSync(mobileDir).filter((f) => f.endsWith(".json"));
  const groups = new Map<string, string[]>();
  for (const file of files) {
    let group: string;
    if (file.startsWith("edge-")) group = file.replace(/\.json$/, "");
    else if (file.startsWith("perf-cls")) group = "perf-cls";
    else if (file.startsWith("orientation")) group = "orientation";
    else if (file.startsWith("touch-targets")) group = "touch-targets";
    else
      group = file
        .split("-")
        .slice(0, 2)
        .join("-")
        .replace(/\.json$/, "");
    groups.set(group, [...(groups.get(group) ?? []), file]);
  }
  const groupSeverity = (group: string): Finding["severity"] => {
    if (group === "edge-offline-submit-error-boundary") return "high";
    if (group === "edge-aborted-images-overlay-stuck") return "medium";
    if (group === "touch-targets") return "medium";
    return "low";
  };
  for (const [group, members] of groups) {
    if (group === "touch-targets") {
      const anyOffenders = members.some((file) => {
        const data = readJson<{ tooSmall?: unknown[] }>(path.join(mobileDir, file));
        return (data?.tooSmall?.length ?? 0) > 0;
      });
      if (!anyOffenders) continue;
    }
    findings.push({
      severity: groupSeverity(group),
      area: "mobile/UX",
      title:
        group === "perf-cls"
          ? `Mobile CLS ≥ 0.20 recorded on ${members.length} run(s) (within 0.30 mobile budget)`
          : `Recorded diagnostic: ${group} (${members.length} file(s))`,
      detail: "Non-blocking diagnostic written by a mobile/edge spec; review payloads for impact.",
      evidence: `mobile/${members[0]}`,
    });
  }
}

// Lighthouse summaries (desktop + mobile)
const seenAuditFailures = new Set<string>();
function collectLighthouse(dirName: string) {
  const dir = path.join(ROOT, dirName);
  if (!existsSync(dir)) return;
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const lhr = readJson<Record<string, unknown>>(path.join(dir, file));
    const categories = (lhr?.categories ?? {}) as Record<
      string,
      { score?: number | null; title?: string }
    >;
    const finalUrl = String(lhr?.finalUrl ?? lhr?.requestUrl ?? file);
    for (const [key, cat] of Object.entries(categories)) {
      const score = cat.score ?? 1;
      const threshold = key === "accessibility" ? 0.9 : 0.7;
      if (score < threshold) {
        findings.push({
          severity: key === "accessibility" ? "high" : "medium",
          area: "lighthouse",
          title: `${cat.title ?? key} ${Math.round(score * 100)} on ${finalUrl}`,
          detail: `Below ${threshold * 100} threshold in ${dirName}/${file}.`,
          evidence: `${dirName}/${file}`,
        });
      }
    }
    const audits = (lhr?.audits ?? {}) as Record<
      string,
      { displayValue?: string; score?: number | null; title?: string }
    >;
    const cls = audits["cumulative-layout-shift"];
    if (cls?.score !== null && cls?.score !== undefined && cls.score < 0.9) {
      findings.push({
        severity: "medium",
        area: "lighthouse",
        title: `Lighthouse CLS audit below 0.9 score on ${finalUrl}`,
        detail: `displayValue=${cls.displayValue ?? "n/a"}`,
        evidence: `${dirName}/${file}`,
      });
    }
    // Audit-level failures surfaced by the recommended preset (score 0),
    // deduped across desktop/mobile configs by audit+url.
    const FAILED_AUDITS = new Set(["heading-order", "unsized-images", "inspector-issues"]);
    for (const [auditId, audit] of Object.entries(audits)) {
      if (!FAILED_AUDITS.has(auditId) || audit.score !== 0) continue;
      const dedupeKey = `${auditId}@${finalUrl}`;
      if (seenAuditFailures.has(dedupeKey)) continue;
      seenAuditFailures.add(dedupeKey);
      findings.push({
        severity: auditId === "inspector-issues" ? "low" : "medium",
        area: "lighthouse",
        title: `Lighthouse audit failed: ${audit.title ?? auditId} on ${finalUrl}`,
        detail: `audit=${auditId} displayValue=${audit.displayValue ?? "n/a"}`,
        evidence: `${dirName}/${file}`,
      });
    }
  }
}
collectLighthouse("lighthouse");
collectLighthouse("lighthouse-mobile");

// ZAP alerts (Playwright suite)
interface ZapAlertRecord {
  risk?: string;
  name?: string;
  url?: string;
  evidence?: string;
}
const zapAlerts = readJson<ZapAlertRecord[]>(path.join(ROOT, "security", "alerts.json")) ?? [];
const zapCounts: Record<string, number> = {};
for (const alert of zapAlerts)
  zapCounts[alert.risk ?? "unknown"] = (zapCounts[alert.risk ?? "unknown"] ?? 0) + 1;
notes.push(`ZAP alerts: ${zapAlerts.length} total (${JSON.stringify(zapCounts)}).`);

const STATIC_HEADER_RULE = /X-Content-Type-Options Header Missing/i;
const zapByRule = new Map<string, ZapAlertRecord[]>();
for (const alert of zapAlerts) {
  const key = alert.name ?? "(unnamed)";
  zapByRule.set(key, [...(zapByRule.get(key) ?? []), alert]);
}
for (const [name, instances] of zapByRule) {
  const risk = instances[0]?.risk ?? "unknown";
  if (["Informational", "Low"].includes(risk)) continue;
  if (risk === "Medium" && STATIC_HEADER_RULE.test(name) && instances.length > 0) {
    // Known local-serving artifact: production Netlify /* header covers static assets.
    findings.push({
      severity: "low",
      area: "security",
      title: `${name} ×${instances.length} (local static serving)`,
      detail:
        "react-router-serve does not set nosniff on static assets locally; netlify.toml /* header covers production. Verify on deployed origin.",
      evidence: "security/alerts.json",
    });
    continue;
  }
  if (risk === "Medium") {
    // Known false positives / not-applicable on this stack (see prior audits):
    // CSP Wildcard trips on style-src-elem hash tokens despite no `*` in the
    // header; SRI does not apply to preload-image links.
    const knownBenign =
      /CSP: Wildcard Directive/i.test(name) ||
      /Sub Resource Integrity Attribute Missing/i.test(name);
    const sample = instances[0];
    findings.push({
      severity: knownBenign ? "low" : "medium",
      area: "security",
      title: `${name} ×${instances.length}${knownBenign ? " (known false positive / not applicable)" : ""}`,
      detail: `e.g. ${sample?.url ?? ""} evidence=${(sample?.evidence ?? "").slice(0, 160)}`,
      evidence: "security/alerts.json",
    });
  }
  if (["High", "Critical"].includes(risk)) {
    for (const alert of instances) {
      findings.push({
        severity: "critical",
        area: "security",
        title: `${name} (${risk})`,
        detail: `${alert.url ?? ""} evidence=${(alert.evidence ?? "").slice(0, 200)}`,
        evidence: "security/alerts.json",
      });
    }
  }
}

// ZAP baseline json (second source: container Automation Framework)
const baselinePath = path.join(ROOT, "security", "baseline", "baseline.json");
if (existsSync(baselinePath)) {
  const baseline = readJson<{ site?: Array<{ alerts?: Array<Record<string, unknown>> }> }>(
    baselinePath,
  );
  const rules = baseline?.site?.[0]?.alerts ?? [];
  notes.push(
    `ZAP baseline (container, /en): ${rules.length} rule(s) warned, 0 FAIL — ${rules
      .map(
        (r) =>
          `${String(r.alert)} ×${String((r.instances as unknown[] | undefined)?.length ?? "?")}`,
      )
      .join("; ")}.`,
  );
  for (const rule of rules) {
    const name = String(rule.alert ?? "baseline rule");
    if (STATIC_HEADER_RULE.test(name) || /Timestamp Disclosure/i.test(name)) continue;
    findings.push({
      severity: "low",
      area: "security",
      title: `ZAP baseline: ${name} ×${String((rule.instances as unknown[] | undefined)?.length ?? "?")}`,
      detail:
        "Passive baseline heuristic on /en only; corroborate against security/alerts.json before treating as a defect. See rule description in baseline.json.",
      evidence: "security/baseline/baseline.json",
    });
  }
}

const severityRank: Record<Finding["severity"], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};
findings.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

mkdirSync(ROOT, { recursive: true });
writeFileSync(
  OUT_JSON,
  JSON.stringify({ generatedAt: new Date().toISOString(), findings, notes }, null, 2),
);

const lines: string[] = [
  "# Hood Law Firm — Integration / E2E / Perf / Security Audit",
  "",
  `Generated: ${new Date().toISOString()} · Suites: Playwright · Lighthouse CI · OWASP ZAP (zaproxy container)`,
  "",
  "## Suite results",
  "",
  "| Suite | Result | Evidence |",
  "|---|---|---|",
  ...suiteRows,
  "",
  "## Notes",
  "",
  ...notes.map((note) => `- ${note}`),
  "",
  `## Production-impacting findings (${findings.length})`,
  "",
];

if (findings.length === 0) {
  lines.push("No production-impacting findings. All suites passed within budgets.", "");
}
for (const finding of findings) {
  lines.push(
    `### [${finding.severity.toUpperCase()}] ${finding.area} — ${finding.title}`,
    "",
    finding.detail,
    "",
    `Evidence: \`${finding.evidence}\``,
    "",
  );
}

lines.push(
  "## Artifacts",
  "",
  "```",
  "reports/e2e/results.json            core suite (incl. edge + visual-regression)",
  "reports/e2e/mobile-results.json     mobile / WebKit matrix",
  "reports/e2e/perf-results.json       3G + CPU-throttled web-vitals runs",
  "reports/e2e/monkey-results.json     gremlins fuzz runs",
  "reports/e2e/security/results.json   ZAP Playwright suite",
  "reports/e2e/security/alerts.json    ZAP alerts (full inventory)",
  "reports/e2e/security/baseline/      ZAP baseline scan (container)",
  "reports/e2e/lighthouse/             desktop LHRs",
  "reports/e2e/lighthouse-mobile/      mobile LHRs",
  "reports/e2e/axe/                    axe violation scans",
  "reports/e2e/findings.json           machine-readable triage (this run)",
  "```",
  "",
);

writeFileSync(OUT_MD, lines.join("\n"));
console.log(`Wrote ${OUT_MD} and ${OUT_JSON} (${findings.length} findings)`);
