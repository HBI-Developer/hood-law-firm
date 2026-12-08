import { existsSync } from "node:fs";
import Database from "better-sqlite3";
import { prepareTestDatabase, TEST_DB_PATH } from "./db";

/** Reads the test DB copy so specs do not depend on a moving seed slug. */
export function firstArticleSlug(lang: "en" | "ar" = "en"): string {
  if (!existsSync(TEST_DB_PATH)) prepareTestDatabase();
  const db = new Database(TEST_DB_PATH, { readonly: true });
  const row = db
    .prepare("SELECT slug FROM articles WHERE lang = ? ORDER BY id LIMIT 1")
    .get(lang) as { slug: string } | undefined;
  db.close();
  if (!row) throw new Error(`No ${lang} article found in ${TEST_DB_PATH}`);
  return row.slug;
}
