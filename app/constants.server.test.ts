import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

const dbPath = path.join(os.tmpdir(), `hood-law-constants-${process.pid}.db`);

fs.copyFileSync(path.resolve(process.cwd(), "app/databases/hoodbinadel"), dbPath);
for (const suffix of ["-wal", "-shm"]) {
  fs.rmSync(`${dbPath}${suffix}`, { force: true });
}
vi.stubEnv("DATABASE_PATH", dbPath);

const { hooddb } = await import("./constants.server");
const SQLite = (await import("./classes/SQLite.server")).default;

afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dbPath, { force: true });
  fs.rmSync(`${dbPath}-wal`, { force: true });
  fs.rmSync(`${dbPath}-shm`, { force: true });
});

describe("constants.server", () => {
  it("exposes a wired SQLite singleton", () => {
    expect(hooddb).toBeInstanceOf(SQLite);
  });

  it("routes reads through the singleton to a real database", async () => {
    const [stats, statsError] = await hooddb.getStats("en"),
      [articles, articlesError] = await hooddb.getArticles("en", 1, 0);

    expect(statsError).toBe(false);
    expect(Array.isArray(stats)).toBe(true);
    expect(articlesError).toBe(false);
    expect(Array.isArray(articles)).toBe(true);
  });
});
