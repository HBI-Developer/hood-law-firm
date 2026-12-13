import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { EXPECTED_DATABASE_VERSION } from "../app/databases/migrationVersion.server";

/**
 * Apply pending SQL migrations from app/databases/migrations in filename
 * order. Each migration runs in one transaction and bumps PRAGMA
 * user_version, so re-running the script is a no-op once up to date.
 */
const root = process.cwd(),
  dbPath = process.env.DATABASE_PATH ?? path.join(root, "app/databases/hoodbinadel"),
  migrationsDir = path.join(root, "app/databases/migrations"),
  files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

if (files.length !== EXPECTED_DATABASE_VERSION) {
  throw new Error(
    `Migration count (${files.length}) does not match EXPECTED_DATABASE_VERSION (${EXPECTED_DATABASE_VERSION}). Update both together.`,
  );
}

const sqlite = new Database(dbPath);
sqlite.pragma("busy_timeout = 5000");
sqlite.pragma("foreign_keys = ON");

try {
  for (const [index, file] of files.entries()) {
    const version = index + 1,
      current = sqlite.pragma("user_version", { simple: true }) as number;

    if (current >= version) {
      console.log(`skip ${file} (already at version ${current})`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    sqlite.transaction(() => sqlite.exec(sql))();
    sqlite.pragma(`user_version = ${version}`);
    console.log(`applied ${file} -> version ${version}`);
  }
} finally {
  sqlite.close();
}
