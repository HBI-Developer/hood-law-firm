import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Records diagnostic findings without failing the suite — used for new areas under review. */
export function recordFinding(name: string, data: unknown) {
  const dir = path.join(process.cwd(), "reports", "e2e", "mobile");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    path.join(dir, `${name.replace(/[^a-z0-9]+/gi, "-")}.json`),
    JSON.stringify(data, null, 2),
  );
}
