import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/** ZAP runs in a container: use the host alias it can reach, not localhost. */
let cachedTarget: string | undefined;
export function zapTarget(port = 3000): string {
  if (cachedTarget) return cachedTarget;
  if (process.env.ZAP_TARGET_URL) {
    cachedTarget = process.env.ZAP_TARGET_URL;
    return cachedTarget;
  }
  try {
    const output = execFileSync(
      "podman",
      ["exec", "zaproxy", "getent", "hosts", "host.containers.internal"],
      { encoding: "utf8", timeout: 10_000 },
    );
    const ip = output.trim().split(/\s+/)[0];
    cachedTarget = ip ? `http://${ip}:${port}` : `http://169.254.1.2:${port}`;
  } catch {
    cachedTarget = `http://169.254.1.2:${port}`;
  }
  return cachedTarget;
}

/** Minimal ZAP JSON API client — no extra dependency required. */
function config() {
  if (!process.env.ZAP_API_KEY) {
    try {
      (process as NodeJS.Process & { loadEnvFile?: (file?: string) => void }).loadEnvFile?.(".env");
    } catch {
      // .env is optional when the environment is injected by CI.
    }
  }
  const base = process.env.ZAP_PROXY ?? "http://127.0.0.1:9200";
  const key = process.env.ZAP_API_KEY ?? "";
  if (!key) throw new Error("ZAP_API_KEY is not set");
  return { base, key };
}

async function api<T = unknown>(
  route: string,
  params: Record<string, string | number | boolean> = {},
): Promise<T> {
  const { base, key } = config();
  const url = new URL(`/JSON/${route}`, base);
  url.searchParams.set("apikey", key);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));

  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`ZAP ${route} failed: ${response.status}`);
  const json = (await response.json()) as T & { code?: string; message?: string };
  if (json?.code && json.code !== "ok" && route.includes("/action/")) {
    throw new Error(`ZAP ${route}: ${json.code} ${json.message ?? ""}`);
  }
  return json;
}

export interface ZapAlert {
  name?: string;
  risk?: string;
  confidence?: string;
  url?: string;
  param?: string;
  evidence?: string;
  description?: string;
  solution?: string;
  alertId?: string;
  cweid?: string;
  wascid?: string;
  sourceid?: string;
}

export const zap = {
  version: () => api<{ version: string }>("core/view/version"),
  newSession: (name: string) => api("core/action/newSession", { name }),
  clearAlerts: () => api("core/action/deleteAllAlerts"),
  setMode: (mode: "safe" | "protect" | "attack") => api("core/action/setMode", { mode }),
  newContext: (contextName: string) => api("context/action/newContext", { contextName }),
  setScope: (contextName: string, include: string[], exclude: string[]) =>
    api("context/action/setContextRegexs", {
      contextName,
      incRegexs: JSON.stringify(include),
      excRegexs: JSON.stringify(exclude),
    }),
  setContextInScope: (contextName: string) =>
    api("context/action/setContextInScope", { contextName, booleanInScope: true }),
  sites: async () => {
    const result = await api<{ sites: string[] }>("core/view/sites");
    return result.sites ?? [];
  },
  spiderScan: async (url: string) => {
    const result = await api<{ scanId: string }>("spider/action/scan", { url });
    return result.scanId;
  },
  spiderStatus: async (scanId: string) => {
    const result = await api<{ status: string }>("spider/view/status", { scanId });
    return Number(result.status);
  },
  ascanScan: async (url: string) => {
    const result = await api<{ scanId: string }>("ascan/action/scan", {
      url,
      recurse: false,
      inScopeOnly: true,
    });
    return result.scanId;
  },
  ascanStatus: async (scanId: string) => {
    const result = await api<{ status: string }>("ascan/view/status", { scanId });
    return Number(result.status);
  },
  passiveRecords: async () => {
    const result = await api<{ recordsToScan: string }>("pscan/view/recordsToScan");
    return Number(result.recordsToScan);
  },
  alerts: async () => {
    const result = await api<{ alerts: ZapAlert[] }>("core/view/alerts");
    return result.alerts ?? [];
  },
  generateReport: (title: string, format: "html" | "json") =>
    api<{ value?: string }>("reports/action/generate", {
      title,
      template: format === "html" ? "traditional-html" : "traditional-json",
      reportFormat: format,
    }),
};

export async function waitForZap(
  read: () => Promise<number>,
  expected: number,
  timeoutMs: number,
  label: string,
) {
  const deadline = Date.now() + timeoutMs;
  let last = -1;
  while (Date.now() < deadline) {
    last = await read();
    if (last === expected) return;
    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }
  throw new Error(`${label} did not reach ${expected} (last value: ${last})`);
}

export function writeSecurityReport(alerts: ZapAlert[], base64?: string) {
  const dir = path.join(process.cwd(), "reports", "e2e", "security");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "alerts.json"), JSON.stringify(alerts, null, 2));

  if (base64) {
    try {
      writeFileSync(path.join(dir, "zap-report.html"), Buffer.from(base64, "base64"));
      return;
    } catch {
      // Fall through to the compact local report.
    }
  }

  const rows = alerts
    .map(
      (alert) =>
        `<tr><td>${alert.risk ?? ""}</td><td>${alert.name ?? ""}</td><td>${alert.url ?? ""}</td><td>${alert.param ?? ""}</td></tr>`,
    )
    .join("");
  writeFileSync(
    path.join(dir, "zap-report.html"),
    `<!doctype html><title>ZAP Security Report</title><h1>ZAP Alerts</h1><table border="1"><tr><th>Risk</th><th>Name</th><th>URL</th><th>Param</th></tr>${rows}</table>`,
  );
}
