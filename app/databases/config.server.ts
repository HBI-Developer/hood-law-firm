import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const dbPath = process.env.DATABASE_PATH ?? path.join(process.cwd(), "app/databases/hoodbinadel"),
  readOnly = process.env.DATABASE_READONLY === "true",
  sqlite = new Database(dbPath, { readonly: readOnly });

export const db = drizzle(sqlite, { schema });
