import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { EXPECTED_DATABASE_VERSION } from "./migrationVersion.server";
import * as schema from "./schema";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "app/databases/hoodbinadel");

type SqliteHandle = InstanceType<typeof Database>;

function openDatabase(
  pathname: string,
  readOnly: boolean,
): { sqlite: SqliteHandle; writable: boolean } {
  if (readOnly) {
    const sqlite = new Database(pathname, { readonly: true, fileMustExist: true });
    sqlite.pragma("busy_timeout = 5000");
    sqlite.pragma("foreign_keys = ON");
    return { sqlite, writable: false };
  }

  let sqlite: SqliteHandle | undefined;
  try {
    sqlite = new Database(pathname);
    sqlite.pragma("busy_timeout = 5000");
    sqlite.pragma("foreign_keys = ON");
    // WAL keeps readers from blocking the single writer on self-hosted runs.
    // On a read-only bundle this throws and we fall back to a readonly handle.
    sqlite.pragma("journal_mode = WAL");
    return { sqlite, writable: true };
  } catch (error) {
    sqlite?.close();
    console.warn(
      `Database at ${pathname} is not writable (${error instanceof Error ? error.message : String(error)}); opening read-only. View increments will be skipped.`,
    );
    const fallback = new Database(pathname, { readonly: true, fileMustExist: true });
    fallback.pragma("busy_timeout = 5000");
    fallback.pragma("foreign_keys = ON");
    return { sqlite: fallback, writable: false };
  }
}

// Serverless runtimes (Netlify/Lambda) have a read-only filesystem, so
// default to a read-only handle there unless explicitly overridden.
const readOnly =
  process.env.DATABASE_READONLY === "true" ||
  (process.env.DATABASE_READONLY !== "false" && Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME));

const { sqlite, writable: dbWritable } = openDatabase(dbPath, readOnly);

const databaseVersion = sqlite.pragma("user_version", { simple: true }) as number;
if (databaseVersion !== EXPECTED_DATABASE_VERSION) {
  sqlite.close();
  throw new Error(
    `Database schema version ${databaseVersion} does not match expected ${EXPECTED_DATABASE_VERSION}. Run "pnpm db:migrate" before starting the server.`,
  );
}

export { dbWritable };
export const db = drizzle(sqlite, { schema });
