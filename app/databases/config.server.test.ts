import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

interface FakeSqlite {
  pathname: string;
  options?: { readonly?: boolean; fileMustExist?: boolean };
  pragmas: string[];
  closed: boolean;
  pragma: (statement: string, options?: { simple?: boolean }) => unknown;
  close: () => void;
}

const state = vi.hoisted(() => ({
  instances: [] as FakeSqlite[],
  behavior: {
    version: 1,
    failWalWith: null as unknown,
    failConstructWith: null as unknown,
  },
}));

vi.mock("better-sqlite3", () => ({
  default: class FakeDatabase {
    pathname: string;
    options?: { readonly?: boolean; fileMustExist?: boolean };
    pragmas: string[] = [];
    closed = false;

    constructor(pathname: string, options?: { readonly?: boolean; fileMustExist?: boolean }) {
      this.pathname = pathname;
      this.options = options;
      if (state.behavior.failConstructWith) {
        const failure = state.behavior.failConstructWith;
        state.behavior.failConstructWith = null;
        throw failure;
      }
      state.instances.push(this as unknown as FakeSqlite);
    }

    pragma(statement: string, options?: { simple?: boolean }) {
      this.pragmas.push(statement);
      if (statement === "user_version") return state.behavior.version;
      if (statement === "journal_mode = WAL" && state.behavior.failWalWith) {
        throw state.behavior.failWalWith;
      }
      void options;
      return undefined;
    }

    close() {
      this.closed = true;
    }
  },
}));

const drizzleMock = vi.hoisted(() =>
  vi.fn((sqlite: unknown, options: unknown) => ({ sqlite, options })),
);

vi.mock("drizzle-orm/better-sqlite3", () => ({ drizzle: drizzleMock }));

async function loadConfig() {
  return import("./config.server");
}

function resetState() {
  state.instances.length = 0;
  state.behavior = { version: 1, failWalWith: null, failConstructWith: null };
  drizzleMock.mockClear();
}

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetState();
  delete process.env.DATABASE_PATH;
  delete process.env.DATABASE_READONLY;
  delete process.env.AWS_LAMBDA_FUNCTION_NAME;
});

describe("databases/config.server openDatabase", () => {
  it("opens a writable handle with WAL when the path is writable", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");

    const { db, dbWritable } = await loadConfig();

    expect(dbWritable).toBe(true);
    expect(state.instances).toHaveLength(1);
    expect(state.instances[0]?.options).toBeUndefined();
    expect(state.instances[0]?.pragmas).toEqual([
      "busy_timeout = 5000",
      "foreign_keys = ON",
      "journal_mode = WAL",
      "user_version",
    ]);
    expect(drizzleMock).toHaveBeenCalledWith(state.instances[0], expect.anything());
    expect(db).toMatchObject({ sqlite: state.instances[0] });
  });

  it("defaults the path to the bundled database under the cwd", async () => {
    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(true);
    expect(state.instances[0]?.pathname).toBe(
      path.join(process.cwd(), "app/databases/hoodbinadel"),
    );
  });

  it("opens read-only without WAL when DATABASE_READONLY=true", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    vi.stubEnv("DATABASE_READONLY", "true");

    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(false);
    expect(state.instances[0]?.options).toEqual({ readonly: true, fileMustExist: true });
    expect(state.instances[0]?.pragmas).toEqual([
      "busy_timeout = 5000",
      "foreign_keys = ON",
      "user_version",
    ]);
  });

  it("opens read-only in a Lambda runtime when DATABASE_READONLY is unset", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    vi.stubEnv("AWS_LAMBDA_FUNCTION_NAME", "hoodbinadel");

    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(false);
    expect(state.instances[0]?.options).toEqual({ readonly: true, fileMustExist: true });
    expect(state.instances[0]?.pragmas).toEqual([
      "busy_timeout = 5000",
      "foreign_keys = ON",
      "user_version",
    ]);
  });

  it("opens writable in a Lambda runtime when DATABASE_READONLY=false", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    vi.stubEnv("DATABASE_READONLY", "false");
    vi.stubEnv("AWS_LAMBDA_FUNCTION_NAME", "hoodbinadel");

    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(true);
    expect(state.instances[0]?.options).toBeUndefined();
    expect(state.instances[0]?.pragmas).toContain("journal_mode = WAL");
  });

  it("falls back to read-only when WAL cannot be enabled", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    state.behavior.failWalWith = new Error("attempt to write a readonly database");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(false);
    expect(state.instances).toHaveLength(2);
    expect(state.instances[0]?.closed).toBe(true);
    expect(state.instances[1]?.options).toEqual({ readonly: true, fileMustExist: true });
    expect(state.instances[1]?.pragmas).toEqual([
      "busy_timeout = 5000",
      "foreign_keys = ON",
      "user_version",
    ]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("/tmp/app.db is not writable (attempt to write a readonly database)"),
    );
  });

  it("stringifies non-Error failures when falling back", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    state.behavior.failWalWith = "disk went away";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("(disk went away)"));
  });

  it("falls back when constructing the writable handle throws", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    state.behavior.failConstructWith = new Error("unable to open database file");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { dbWritable } = await loadConfig();

    expect(dbWritable).toBe(false);
    expect(state.instances).toHaveLength(1);
    expect(state.instances[0]?.options).toEqual({ readonly: true, fileMustExist: true });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("(unable to open database file)"));
  });

  it("closes and throws on a schema version mismatch", async () => {
    vi.stubEnv("DATABASE_PATH", "/tmp/app.db");
    state.behavior.version = 2;

    await expect(loadConfig()).rejects.toThrow(
      'Database schema version 2 does not match expected 1. Run "pnpm db:migrate" before starting the server.',
    );
    expect(state.instances[0]?.closed).toBe(true);
  });
});
