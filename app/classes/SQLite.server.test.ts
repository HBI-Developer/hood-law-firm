import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { afterAll, describe, expect, it, vi } from "vitest";

const dbPath = path.join(os.tmpdir(), `hood-law-views-${process.pid}.db`);

fs.copyFileSync(path.resolve(process.cwd(), "app/databases/hoodbinadel"), dbPath);
vi.stubEnv("DATABASE_PATH", dbPath);

function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("expected a defined value");
  return value;
}

const SQLite = (await import("./SQLite.server")).default;

afterAll(() => {
  fs.rmSync(dbPath, { force: true });
  fs.rmSync(`${dbPath}-wal`, { force: true });
  fs.rmSync(`${dbPath}-shm`, { force: true });
});

describe("SQLite.incrementArticleViews", () => {
  it("counts concurrent increments without losing updates", async () => {
    const store = new SQLite(),
      [articles] = await store.getArticles("en", 1, 0),
      article = articles[0];

    expect(article).toBeDefined();
    const before = article.views ?? 0;

    const [first, second] = await Promise.all([
      store.incrementArticleViews(article.id),
      store.incrementArticleViews(article.id),
    ]);

    expect(first[1]).toBe(false);
    expect(second[1]).toBe(false);
    expect([first[0], second[0]].sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([
      before + 1,
      before + 2,
    ]);

    const [reloaded] = await store.getArticle(article.lang as Locale, article.slug);
    expect(reloaded?.views).toBe(before + 2);
  });

  it("returns [null, false] for an unknown article id", async () => {
    const store = new SQLite();

    await expect(store.incrementArticleViews(Number.MAX_SAFE_INTEGER)).resolves.toEqual([
      null,
      false,
    ]);
  });
});

describe("SQLite reference collections", () => {
  it("reads stats per language and falls back to the default language", async () => {
    const store = new SQLite();

    const [en, enError] = await store.getStats("en"),
      [ar, arError] = await store.getStats("ar"),
      [fallback, fallbackError] = await store.getStats("" as Locale);

    expect(enError).toBe(false);
    expect(arError).toBe(false);
    expect(fallbackError).toBe(false);
    expect(en).toHaveLength(3);
    expect(ar).toHaveLength(3);
    expect(fallback).toEqual(en);
    expect(en[0]?.lang).toBe("en");
    expect(ar[0]?.lang).toBe("ar");
  });

  it("serves cached collections as copies immune to caller mutation", async () => {
    const store = new SQLite();

    const [first] = await store.getStats("en");
    first.push({ id: 9999 } as never);
    if (first[0]) first[0].stat = -12345;

    const [second] = await store.getStats("en");
    expect(second).toHaveLength(3);
    expect(second[0]?.stat).not.toBe(-12345);
  });

  it("reads awards and testimonials", async () => {
    const store = new SQLite();

    const [awards, awardsError] = await store.getAwards(),
      [en, enError] = await store.getTestimonials("en"),
      [ar, arError] = await store.getTestimonials("ar");

    expect(awardsError).toBe(false);
    expect(awards).toHaveLength(12);
    expect(enError).toBe(false);
    expect(arError).toBe(false);
    expect(en.length).toBeGreaterThan(0);
    expect(ar.length).toBeGreaterThan(0);
    expect(en[0]?.lang).toBe("en");
    expect(ar[0]?.lang).toBe("ar");
  });

  it("resolves team names and bios into the requested language", async () => {
    const store = new SQLite();

    const [en, enError] = await store.getTeams("en"),
      [ar, arError] = await store.getTeams("ar"),
      [fallback] = await store.getTeams("" as Locale);

    expect(enError).toBe(false);
    expect(arError).toBe(false);
    expect(en).toHaveLength(20);
    expect(ar).toHaveLength(20);
    expect(fallback).toEqual(en);

    for (const member of en) {
      expect(member.name).toBeTruthy();
      expect(member.bio).toBeTruthy();
      expect(member.image).toBeTruthy();
    }
    const enById = new Map(en.map((m) => [m.id, m])),
      arById = new Map(ar.map((m) => [m.id, m]));
    for (const [id, member] of enById) {
      expect(arById.get(id)?.name).not.toBe(member.name);
    }
  });

  it("reads services list and by slug+language", async () => {
    const store = new SQLite();

    const [en, enError] = await store.getServices("en"),
      [found, foundError] = await store.getService("en", "general-legal"),
      [arabic] = await store.getService("ar", "general-legal"),
      [missing, missingError] = await store.getService("en", "no-such-service"),
      [emptySlug, emptyError] = await store.getService("en", "");

    expect(enError).toBe(false);
    expect(en).toHaveLength(3);
    expect(foundError).toBe(false);
    expect(found?.label).toBe("General Legal Services");
    expect(arabic?.label).toBe("قانون الخدمات العامة");
    expect(missing).toBeUndefined();
    expect(missingError).toBe(false);
    expect(emptySlug).toBeUndefined();
    expect(emptyError).toBe(false);
  });
});

describe("SQLite careers", () => {
  it("counts careers per language, including the zero case", async () => {
    const store = new SQLite();

    await expect(store.getCareersCount("en")).resolves.toEqual([3, false]);
    await expect(store.getCareersCount("ar")).resolves.toEqual([3, false]);
    await expect(store.getCareersCount("" as Locale)).resolves.toEqual([3, false]);
    await expect(store.getCareersCount("fr" as Locale)).resolves.toEqual([0, false]);
  });

  it("paginates careers newest-first", async () => {
    const store = new SQLite();

    const [page, error] = await store.getCareers("en", 2, 0),
      [rest] = await store.getCareers("en", 2, 2),
      [beyond] = await store.getCareers("en", 2, 99);

    expect(error).toBe(false);
    expect(page).toHaveLength(2);
    expect(rest).toHaveLength(1);
    expect(beyond).toHaveLength(0);
    expect(must(page[0]).id).toBeGreaterThan(must(page[1]).id);
    expect(must(page[0]).lang).toBe("en");
  });

  it("reads a careers page with its total inside one call", async () => {
    const store = new SQLite();

    const [firstPage, firstError] = await store.getCareersPage("en", 1, 2),
      [secondPage] = await store.getCareersPage("en", 2, 2),
      [empty, emptyError] = await store.getCareersPage("fr" as Locale, 1, 2);

    expect(firstError).toBe(false);
    expect(firstPage.totalCount).toBe(3);
    expect(firstPage.items).toHaveLength(2);
    expect(secondPage.totalCount).toBe(3);
    expect(secondPage.items).toHaveLength(1);
    expect(secondPage.items[0]?.id).toBeLessThan(must(firstPage.items[1]).id);
    expect(emptyError).toBe(false);
    expect(empty).toEqual({ items: [], totalCount: 0 });
  });
});

describe("SQLite articles", () => {
  it("counts articles per language, including the zero case", async () => {
    const store = new SQLite();

    await expect(store.getArticleCount("en")).resolves.toEqual([11, false]);
    await expect(store.getArticleCount("ar")).resolves.toEqual([11, false]);
    await expect(store.getArticleCount("fr" as Locale)).resolves.toEqual([0, false]);
  });

  it("lists articles newest-first with limit and offset", async () => {
    const store = new SQLite();

    const [page, error] = await store.getArticles("en", 2, 0),
      [nextPage] = await store.getArticles("en", 2, 2);

    expect(error).toBe(false);
    expect(page).toHaveLength(2);
    expect(nextPage).toHaveLength(2);
    expect(must(page[0]).createdAt).toBeGreaterThanOrEqual(must(page[1]).createdAt);
    expect(must(page[1]).id).toBeGreaterThan(must(nextPage[0]).id);
  });

  it("reads an articles page with totals and the empty-language case", async () => {
    const store = new SQLite();

    const [page, error] = await store.getArticlesPage("en", 1, 6),
      [lastPage] = await store.getArticlesPage("en", 2, 6),
      [empty, emptyError] = await store.getArticlesPage("fr" as Locale, 1, 6);

    expect(error).toBe(false);
    expect(page.totalCount).toBe(11);
    expect(page.items).toHaveLength(6);
    expect(lastPage.items).toHaveLength(5);
    expect(emptyError).toBe(false);
    expect(empty).toEqual({ items: [], totalCount: 0 });
  });

  it("loads an article with its author and misses cleanly", async () => {
    const store = new SQLite(),
      [articles] = await store.getArticles("en", 1, 0),
      article = must(articles[0]);

    const [found, foundError] = await store.getArticle("en", article.slug),
      [wrongLang] = await store.getArticle("ar", article.slug),
      [missing, missingError] = await store.getArticle("en", "no-such-article"),
      [emptySlug] = await store.getArticle("en", "");

    expect(foundError).toBe(false);
    expect(found?.id).toBe(article.id);
    expect(found?.authorDetails?.id).toBe(article.author);
    expect(found?.authorDetails?.nameEn).toBeTruthy();
    // The same slug exists in Arabic, so the Arabic lookup finds its twin.
    expect(wrongLang?.lang).toBe("ar");
    expect(missing).toBeUndefined();
    expect(missingError).toBe(false);
    expect(emptySlug).toBeUndefined();
  });

  it("finds previous and next articles around a middle article", async () => {
    const store = new SQLite(),
      [articles] = await store.getArticles("en", 11, 0),
      middle = must(articles[5]);

    const [prev, prevError] = await store.getPrevArticle("en", middle.createdAt, middle.id),
      [next, nextError] = await store.getNextArticle("en", middle.createdAt, middle.id);

    expect(prevError).toBe(false);
    expect(nextError).toBe(false);
    expect(prev?.id).toBe(must(articles[6]).id);
    expect(next?.id).toBe(must(articles[4]).id);
  });

  it("finds adjacent articles by timestamp alone when no id is given", async () => {
    const store = new SQLite(),
      [articles] = await store.getArticles("en", 11, 0),
      middle = must(articles[5]);

    const [prev] = await store.getPrevArticle("en", middle.createdAt),
      [next] = await store.getNextArticle("en", middle.createdAt);

    expect(prev?.createdAt).toBeLessThan(middle.createdAt);
    expect(next?.createdAt).toBeGreaterThan(middle.createdAt);
  });

  it("returns nothing beyond the newest and oldest articles", async () => {
    const store = new SQLite(),
      [articles] = await store.getArticles("en", 11, 0),
      newest = must(articles[0]),
      oldest = must(articles[articles.length - 1]);

    const [nextOfNewest, nextError] = await store.getNextArticle("en", newest.createdAt, newest.id),
      [prevOfOldest, prevError] = await store.getPrevArticle("en", oldest.createdAt, oldest.id);

    expect(nextOfNewest).toBeUndefined();
    expect(nextError).toBe(false);
    expect(prevOfOldest).toBeUndefined();
    expect(prevError).toBe(false);
  });
});

describe("SQLite legal pages", () => {
  it("reads legal documents by slug and language", async () => {
    const store = new SQLite();

    const [en, enError] = await store.getLegal("en", "privacy-policy"),
      [ar] = await store.getLegal("ar", "privacy-policy"),
      [missing, missingError] = await store.getLegal("en", "no-such-page"),
      [emptySlug, emptyError] = await store.getLegal("en", "");

    expect(enError).toBe(false);
    expect(en?.slug).toBe("privacy-policy");
    expect(en?.lang).toBe("en");
    expect(ar?.lang).toBe("ar");
    expect(missing).toBeUndefined();
    expect(missingError).toBe(false);
    expect(emptySlug).toBeUndefined();
    expect(emptyError).toBe(false);
  });
});

describe("SQLite adjacency tiebreaks and slug fallbacks (inserted rows)", () => {
  it("breaks equal-timestamp ties by id and honours slug fallbacks", async () => {
    const raw = new Database(dbPath);
    raw.pragma("busy_timeout = 5000");
    const T = 4_102_444_800_000;

    try {
      const insertA = raw
        .prepare(
          "INSERT INTO articles (title, image, content, slug, lang, created_at, modified_at, views) VALUES ('A', 'i', 'c', 'tie-a', 'en', ?, ?, 0)",
        )
        .run(T, T);
      const insertB = raw
        .prepare(
          "INSERT INTO articles (title, image, content, slug, lang, created_at, modified_at, views) VALUES ('B', 'i', 'c', 'tie-b', 'en', ?, ?, 0)",
        )
        .run(T, T);
      raw
        .prepare(
          "INSERT INTO articles (title, image, content, slug, lang, created_at, modified_at, views) VALUES ('Empty', 'i', 'c', '', 'en', 1000, 1000, 0)",
        )
        .run();
      raw
        .prepare(
          "INSERT INTO services (image, icon, label, overview, description, features, process, reasons, faq, slug, lang) VALUES ('i', 'i', 'Empty Slug Service', 'o', 'd', 'f', 'p', 'r', 'q', '', 'en')",
        )
        .run();
      raw
        .prepare(
          "INSERT INTO legal (title, content, slug, lang) VALUES ('Fallback', 'c', '404', 'en')",
        )
        .run();

      const store = new SQLite(),
        idA = Number(insertA.lastInsertRowid),
        idB = Number(insertB.lastInsertRowid);

      const [prev] = await store.getPrevArticle("en", T, idB),
        [next] = await store.getNextArticle("en", T, idA),
        [prevNoId] = await store.getPrevArticle("en", T),
        [emptyArticle] = await store.getArticle("en", ""),
        [emptyService] = await store.getService("en", ""),
        [fallbackLegal] = await store.getLegal("en", "");

      expect(prev?.slug).toBe("tie-a");
      expect(next?.slug).toBe("tie-b");
      expect(prevNoId?.slug).not.toBe("tie-a");
      expect(prevNoId?.createdAt).toBeLessThan(T);
      expect(emptyArticle?.slug).toBe("");
      expect(emptyService?.label).toBe("Empty Slug Service");
      expect(fallbackLegal?.slug).toBe("404");
    } finally {
      raw.prepare("DELETE FROM articles WHERE slug IN ('tie-a', 'tie-b', '')").run();
      raw.prepare("DELETE FROM services WHERE slug = ''").run();
      raw.prepare("DELETE FROM legal WHERE slug = '404'").run();
      raw.close();
    }
  });
});
