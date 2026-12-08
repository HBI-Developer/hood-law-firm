import { beforeEach, describe, expect, it, vi } from "vitest";
import SQLite from "./SQLite.server";

interface RecordedCall {
  kind: string;
  args: unknown[];
}

const { state, dbFake } = vi.hoisted(() => {
  const state = {
      queryError: null as unknown,
      findFirstResult: undefined as unknown,
      findManyResult: [] as unknown,
      selectResult: [] as unknown,
      selectError: null as unknown,
      allQueue: [] as unknown[],
      updateQueue: [] as Array<() => Promise<unknown>>,
      calls: [] as RecordedCall[],
      updateCalls: 0,
      transactionError: null as unknown,
    },
    query =
      (kind: string, first: boolean) =>
      async (...args: unknown[]) => {
        state.calls.push({ kind, args });
        if (state.queryError) throw state.queryError;
        return first ? state.findFirstResult : state.findManyResult;
      };

  class SelectBuilder {
    from() {
      return this;
    }
    where() {
      return this;
    }
    orderBy() {
      return this;
    }
    limit() {
      return this;
    }
    offset() {
      return this;
    }
    all() {
      const next = state.allQueue.shift();
      if (next instanceof Error) throw next;
      return next;
    }
    // biome-ignore lint/suspicious/noThenProperty: intentional thenable fake for Drizzle's awaited query builder
    then(onFulfilled?: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) {
      const result = state.selectError
        ? Promise.reject(state.selectError)
        : Promise.resolve(state.selectResult);
      return result.then(onFulfilled, onRejected);
    }
  }

  const txFake = {
      select: (...args: unknown[]) => {
        state.calls.push({ kind: "tx.select", args });
        return new SelectBuilder();
      },
    },
    dbFake = {
      query: {
        stats: { findMany: query("stats.findMany", false) },
        testimonials: { findMany: query("testimonials.findMany", false) },
        services: {
          findMany: query("services.findMany", false),
          findFirst: query("services.findFirst", true),
        },
        careers: { findMany: query("careers.findMany", false) },
        articles: {
          findMany: query("articles.findMany", false),
          findFirst: query("articles.findFirst", true),
        },
        legal: { findFirst: query("legal.findFirst", true) },
      },
      select: (...args: unknown[]) => {
        state.calls.push({ kind: "select", args });
        return new SelectBuilder();
      },
      transaction: (callback: (tx: typeof txFake) => unknown) => {
        if (state.transactionError) throw state.transactionError;
        return callback(txFake);
      },
      update: () => {
        state.updateCalls += 1;
        return {
          set: () => ({
            where: () => ({
              returning: () => {
                const next = state.updateQueue.shift();
                return next ? next() : Promise.resolve([]);
              },
            }),
          }),
        };
      },
    };

  return { state, dbFake };
});

vi.mock("~/databases/config.server", () => ({ db: dbFake, dbWritable: true }));

function calls(kind: string) {
  return state.calls.filter((call) => call.kind === kind);
}

/** Flatten a Drizzle SQL expression into comparable text (columns, params, operators). */
function sqlText(node: unknown): string {
  const parts: string[] = [],
    visit = (value: unknown): void => {
      if (!value || typeof value !== "object") return;
      const record = value as Record<string, unknown>;
      if (Array.isArray(record.queryChunks)) {
        for (const chunk of record.queryChunks) visit(chunk);
        return;
      }
      if (Array.isArray(record.value)) {
        for (const entry of record.value) {
          parts.push(typeof entry === "string" ? entry : `<${String(entry)}>`);
        }
        return;
      }
      if (typeof record.name === "string" && typeof record.columnType === "string") {
        parts.push(`<col:${record.name}>`);
        return;
      }
      if (typeof record.value === "number" || typeof record.value === "boolean") {
        parts.push(`<param:${String(record.value)}>`);
      }
    };

  visit(node);
  return parts.join(" ");
}

function queryArg(kind: string, index = 0) {
  return (calls(kind)[index]?.args[0] ?? {}) as {
    where?: unknown;
    orderBy?: unknown[];
    limit?: number;
    offset?: number;
  };
}

beforeEach(() => {
  state.queryError = null;
  state.findFirstResult = undefined;
  state.findManyResult = [];
  state.selectResult = [];
  state.selectError = null;
  state.allQueue = [];
  state.updateQueue = [];
  state.calls = [];
  state.updateCalls = 0;
  state.transactionError = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("SQLite cached reference collections (mocked db)", () => {
  it("caches stats per locale, clones on hit, and does not cache failures", async () => {
    const store = new SQLite();
    state.findManyResult = [{ id: 1, stat: 10, lang: "en" }];

    const [first] = await store.getStats("en");
    first.push({ id: 99 } as never);
    const [second] = await store.getStats("en");

    expect(second).toHaveLength(1);
    expect(calls("stats.findMany")).toHaveLength(1);

    // A different locale misses the cache.
    await store.getStats("ar");
    expect(calls("stats.findMany")).toHaveLength(2);

    // Failures are not cached: the next call retries the query.
    state.queryError = new Error("db down");
    await expect(store.getStats("fr" as Locale)).resolves.toEqual([[], true]);
    state.queryError = null;
    state.findManyResult = [{ id: 2, stat: 20, lang: "fr" }];
    const [retried, retriedError] = await store.getStats("fr" as Locale);
    expect(retriedError).toBe(false);
    expect(retried).toEqual([{ id: 2, stat: 20, lang: "fr" }]);
  });

  it("returns [] with error=true when stats/testimonials/services queries fail", async () => {
    const store = new SQLite();
    state.queryError = new Error("db down");

    await expect(store.getStats("en")).resolves.toEqual([[], true]);
    await expect(store.getTestimonials("en")).resolves.toEqual([[], true]);
    await expect(store.getServices("en")).resolves.toEqual([[], true]);
  });

  it("reads awards through select and reports failures", async () => {
    const store = new SQLite();
    state.selectResult = [{ id: 1, name: "Award" }];

    await expect(store.getAwards()).resolves.toEqual([[{ id: 1, name: "Award" }], false]);

    state.selectError = new Error("db down");
    await expect(new SQLite().getAwards()).resolves.toEqual([[], true]);
  });

  it("maps team rows into the requested language with English fallbacks", async () => {
    const store = new SQLite();
    state.selectResult = [
      {
        id: 1,
        job: 2,
        image: "a.png",
        nameAr: "الاسم الأول",
        bioAr: "السيرة الأولى",
        nameEn: null,
        bioEn: null,
      },
      {
        id: 2,
        job: 3,
        image: "b.png",
        nameAr: "الاسم الثاني",
        bioAr: "السيرة الثانية",
        nameEn: "Second Name",
        bioEn: "Second bio",
      },
    ];

    const [en, enError] = await store.getTeams("en"),
      [ar, arError] = await store.getTeams("ar");

    expect(enError).toBe(false);
    expect(arError).toBe(false);
    expect(en).toEqual([
      { id: 1, job: 2, image: "a.png", name: "الاسم الأول", bio: "السيرة الأولى" },
      { id: 2, job: 3, image: "b.png", name: "Second Name", bio: "Second bio" },
    ]);
    expect(ar[0]?.name).toBe("الاسم الأول");
    expect(ar[1]?.name).toBe("الاسم الثاني");
    expect(ar[1]?.bio).toBe("السيرة الثانية");
  });

  it("reports team failures as an empty list with error=true", async () => {
    const store = new SQLite();
    state.selectError = new Error("db down");

    await expect(store.getTeams("en")).resolves.toEqual([[], true]);
  });

  it("returns a found service and undefined on failure", async () => {
    const store = new SQLite();
    state.findFirstResult = { id: 7, slug: "corporate", label: "Corporate" };

    await expect(store.getService("en", "corporate")).resolves.toEqual([
      { id: 7, slug: "corporate", label: "Corporate" },
      false,
    ]);

    state.queryError = new Error("db down");
    await expect(store.getService("en", "corporate")).resolves.toEqual([undefined, true]);
  });
});

describe("SQLite careers and articles (mocked db)", () => {
  it("counts careers and surfaces count failures", async () => {
    const store = new SQLite();
    state.selectResult = [{ value: 7 }];

    await expect(store.getCareersCount("en")).resolves.toEqual([7, false]);

    state.selectError = new Error("db down");
    await expect(store.getCareersCount("en")).resolves.toEqual([0, true]);
  });

  it("returns careers pages and failures", async () => {
    const store = new SQLite();
    state.findManyResult = [{ id: 3 }, { id: 2 }];

    await expect(store.getCareers("en", 2, 0)).resolves.toEqual([[{ id: 3 }, { id: 2 }], false]);

    const careersQuery = queryArg("careers.findMany");
    expect(careersQuery.orderBy).toHaveLength(1);
    expect(sqlText(careersQuery.orderBy?.[0])).toContain("desc");
    expect(sqlText(careersQuery.orderBy?.[0])).toContain("<col:id>");
    expect(careersQuery.limit).toBe(2);
    expect(careersQuery.offset).toBe(0);

    state.queryError = new Error("db down");
    await expect(store.getCareers("en", 2, 0)).resolves.toEqual([[], true]);
  });

  it("reads careers pages transactionally, including a zero total", async () => {
    const store = new SQLite();
    state.allQueue = [[{ value: 5 }], [{ id: 9 }]];

    await expect(store.getCareersPage("en", 1, 2)).resolves.toEqual([
      { items: [{ id: 9 }], totalCount: 5 },
      false,
    ]);

    state.allQueue = [[{ value: 0 }], []];
    await expect(store.getCareersPage("en", 1, 2)).resolves.toEqual([
      { items: [], totalCount: 0 },
      false,
    ]);
  });

  it("reports careers page transaction failures", async () => {
    const store = new SQLite();
    state.transactionError = new Error("db down");

    await expect(store.getCareersPage("en", 1, 2)).resolves.toEqual([
      { items: [], totalCount: 0 },
      true,
    ]);
  });

  it("counts articles with the zero fallback and surfaces failures", async () => {
    const store = new SQLite();
    state.selectResult = [{ value: 0 }];

    await expect(store.getArticleCount("en")).resolves.toEqual([0, false]);

    state.selectError = new Error("db down");
    await expect(store.getArticleCount("en")).resolves.toEqual([0, true]);
  });

  it("returns article lists and failures", async () => {
    const store = new SQLite();
    state.findManyResult = [{ id: 5 }];

    await expect(store.getArticles("en", 1, 0)).resolves.toEqual([[{ id: 5 }], false]);

    const articlesQuery = queryArg("articles.findMany");
    expect(articlesQuery.orderBy).toHaveLength(2);
    expect(sqlText(articlesQuery.orderBy?.[0])).toContain("desc");
    expect(sqlText(articlesQuery.orderBy?.[0])).toContain("<col:created_at>");
    expect(sqlText(articlesQuery.orderBy?.[1])).toContain("desc");
    expect(sqlText(articlesQuery.orderBy?.[1])).toContain("<col:id>");

    state.queryError = new Error("db down");
    await expect(store.getArticles("en", 1, 0)).resolves.toEqual([[], true]);
  });

  it("reads article pages transactionally and reports failures", async () => {
    const store = new SQLite();
    state.allQueue = [[{ value: 11 }], [{ id: 1 }]];

    await expect(store.getArticlesPage("en", 1, 6)).resolves.toEqual([
      { items: [{ id: 1 }], totalCount: 11 },
      false,
    ]);

    state.allQueue = [[{ value: 0 }], []];
    await expect(store.getArticlesPage("en", 1, 6)).resolves.toEqual([
      { items: [], totalCount: 0 },
      false,
    ]);

    state.transactionError = new Error("db down");
    await expect(store.getArticlesPage("en", 1, 6)).resolves.toEqual([
      { items: [], totalCount: 0 },
      true,
    ]);
  });

  it("returns an article and reports lookup failures", async () => {
    const store = new SQLite();
    state.findFirstResult = { id: 4, slug: "post", authorDetails: { id: 2 } };

    await expect(store.getArticle("en", "post")).resolves.toEqual([
      { id: 4, slug: "post", authorDetails: { id: 2 } },
      false,
    ]);

    state.queryError = new Error("db down");
    await expect(store.getArticle("en", "post")).resolves.toEqual([undefined, true]);
  });

  it("finds adjacent articles with and without a current id, and reports failures", async () => {
    const store = new SQLite();
    state.findFirstResult = { id: 41 };

    await expect(store.getPrevArticle("en", 100, 40)).resolves.toEqual([{ id: 41 }, false]);
    await expect(store.getNextArticle("en", 100, 40)).resolves.toEqual([{ id: 41 }, false]);
    await expect(store.getPrevArticle("en", 100)).resolves.toEqual([{ id: 41 }, false]);
    await expect(store.getNextArticle("en", 100)).resolves.toEqual([{ id: 41 }, false]);
    expect(calls("articles.findFirst")).toHaveLength(4);
    for (const call of calls("articles.findFirst")) {
      const arg = call.args[0] as { where: unknown; orderBy: unknown[] };
      expect(arg.where).toBeDefined();
      expect(arg.orderBy).toHaveLength(2);
    }

    // With a current id, the same-timestamp tiebreak on id is part of the
    // where clause; without one, only the timestamp comparison remains.
    const wheres = calls("articles.findFirst").map((call) =>
      sqlText((call.args[0] as { where: unknown }).where),
    );
    expect(wheres[0]).toContain("<col:id>");
    expect(wheres[0]).toContain("<param:40>");
    expect(wheres[0]).toContain("<col:created_at>");
    expect(wheres[0]).toContain("<param:100>");
    expect(wheres[1]).toContain("<col:id>");
    expect(wheres[1]).toContain("<param:40>");
    expect(wheres[2]).not.toContain("<col:id>");
    expect(wheres[2]).not.toContain("<param:40>");
    expect(wheres[2]).toContain("<col:created_at>");
    expect(wheres[3]).not.toContain("<col:id>");
    expect(wheres[3]).toContain("<col:created_at>");

    // Previous searches order descending, next searches ascending.
    const orderBys = calls("articles.findFirst").map((call) =>
      sqlText((call.args[0] as { orderBy: unknown[] }).orderBy?.[0]),
    );
    expect(orderBys[0]).toContain("desc");
    expect(orderBys[1]).toContain("asc");
    expect(orderBys[2]).toContain("desc");
    expect(orderBys[3]).toContain("asc");

    state.queryError = new Error("db down");
    await expect(store.getPrevArticle("en", 100, 40)).resolves.toEqual([undefined, true]);
    await expect(store.getNextArticle("en", 100)).resolves.toEqual([undefined, true]);
  });

  it("returns a legal document and reports failures", async () => {
    const store = new SQLite();
    state.findFirstResult = { id: 1, slug: "privacy-policy" };

    await expect(store.getLegal("en", "privacy-policy")).resolves.toEqual([
      { id: 1, slug: "privacy-policy" },
      false,
    ]);
    expect(calls("legal.findFirst")).toHaveLength(1);

    state.queryError = new Error("db down");
    await expect(store.getLegal("en", "privacy-policy")).resolves.toEqual([undefined, true]);
  });
});

describe("SQLite.incrementArticleViews retries (mocked db)", () => {
  const busyCoded = () => Object.assign(new Error("busy"), { code: "SQLITE_BUSY" });

  it("returns the incremented count on success", async () => {
    const store = new SQLite();
    state.updateQueue = [() => Promise.resolve([{ views: 42 }])];

    await expect(store.incrementArticleViews(4)).resolves.toEqual([42, false]);
    expect(state.updateCalls).toBe(1);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("returns [null, false] when no row matches", async () => {
    const store = new SQLite();
    state.updateQueue = [() => Promise.resolve([])];

    await expect(store.incrementArticleViews(999)).resolves.toEqual([null, false]);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("retries busy errors identified by code, then succeeds", async () => {
    vi.useFakeTimers();
    try {
      const store = new SQLite();
      state.updateQueue = [
        () => Promise.reject(busyCoded()),
        () => Promise.resolve([{ views: 8 }]),
      ];

      let settled = false;
      const pending = store.incrementArticleViews(4).then((result) => {
        settled = true;
        return result;
      });

      // The first backoff is 25ms * (0 + 1): no retry before it elapses.
      await vi.advanceTimersByTimeAsync(24);
      expect(settled).toBe(false);
      expect(state.updateCalls).toBe(1);

      await vi.advanceTimersByTimeAsync(1);
      await expect(pending).resolves.toEqual([8, false]);
      expect(state.updateCalls).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("retries busy errors identified by message text", async () => {
    vi.useFakeTimers();
    try {
      const store = new SQLite();
      state.updateQueue = [
        () => Promise.reject(new Error("database is locked")),
        () => Promise.reject(new Error("SQLITE_BUSY_SNAPSHOT")),
        () => Promise.resolve([{ views: 3 }]),
      ];

      let settled = false;
      const pending = store.incrementArticleViews(4).then((result) => {
        settled = true;
        return result;
      });

      // First backoff 25ms, second 25ms * (1 + 1) = 50ms.
      await vi.advanceTimersByTimeAsync(25);
      expect(state.updateCalls).toBe(2);
      await vi.advanceTimersByTimeAsync(49);
      expect(settled).toBe(false);
      expect(state.updateCalls).toBe(2);

      await vi.advanceTimersByTimeAsync(1);
      await expect(pending).resolves.toEqual([3, false]);
      expect(state.updateCalls).toBe(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("gives up after three busy attempts and logs the failure", async () => {
    const store = new SQLite();
    state.updateQueue = [
      () => Promise.reject(busyCoded()),
      () => Promise.reject(busyCoded()),
      () => Promise.reject(busyCoded()),
      () => Promise.resolve([{ views: 1 }]),
    ];

    await expect(store.incrementArticleViews(4)).resolves.toEqual([null, true]);
    expect(state.updateCalls).toBe(3);
    expect(console.error).toHaveBeenCalledWith(
      "Failed to increment article views:",
      expect.any(Error),
    );
  });

  it("does not retry non-busy database errors", async () => {
    const store = new SQLite();
    state.updateQueue = [
      () => Promise.reject(Object.assign(new Error("constraint failed"), { code: "OTHER" })),
      () => Promise.resolve([{ views: 1 }]),
    ];

    await expect(store.incrementArticleViews(4)).resolves.toEqual([null, true]);
    expect(state.updateCalls).toBe(1);
  });

  it("does not retry non-Error thrown values", async () => {
    const store = new SQLite();
    state.updateQueue = [() => Promise.reject("boom"), () => Promise.resolve([{ views: 1 }])];

    await expect(store.incrementArticleViews(4)).resolves.toEqual([null, true]);
    expect(state.updateCalls).toBe(1);
    expect(console.error).toHaveBeenCalledWith("Failed to increment article views:", "boom");
  });
});
