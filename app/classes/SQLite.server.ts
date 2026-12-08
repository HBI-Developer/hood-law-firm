import { and, asc, count, desc, eq, gt, type InferSelectModel, lt, or, sql } from "drizzle-orm";
import { DEFAULT_LANGUAGE } from "~/constants";
import { db, dbWritable } from "~/databases/config.server";
import {
  articles,
  awards,
  careers,
  legal,
  services,
  stats,
  team,
  testimonials,
} from "~/databases/schema";
import type { TeamMember } from "~/types";
import type { ArticleWithAuthor, HoodDatabase } from "./type";

const resolveLang = (lang: Locale): Locale => lang || DEFAULT_LANGUAGE;

function isBusyError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  // Stryker disable next-line StringLiteral: without a code property the sentinel is only ever compared to "SQLITE_BUSY"
  const code = "code" in error ? String(error.code) : "";
  return (
    code === "SQLITE_BUSY" ||
    error.message.includes("SQLITE_BUSY") ||
    error.message.includes("database is locked")
  );
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function findAdjacentArticle(
  lang: Locale,
  time: number,
  previous: boolean,
  currentId?: number,
) {
  let article: InferSelectModel<typeof articles> | undefined,
    error = false;

  try {
    const sameTimeBefore =
        // Stryker disable next-line ConditionalExpression: adjacentCondition re-guards on currentId, so computing sameTimeBefore in the no-id case is unobservable
        currentId === undefined
          ? undefined
          : previous
            ? and(eq(articles.createdAt, time), lt(articles.id, currentId))
            : and(eq(articles.createdAt, time), gt(articles.id, currentId)),
      adjacentCondition =
        // Stryker disable next-line ConditionalExpression,LogicalOperator,EqualityOperator: sameTimeBefore is undefined exactly when currentId is, so all operands always agree
        currentId === undefined || !sameTimeBefore
          ? previous
            ? lt(articles.createdAt, time)
            : gt(articles.createdAt, time)
          : previous
            ? or(lt(articles.createdAt, time), sameTimeBefore)
            : or(gt(articles.createdAt, time), sameTimeBefore);

    article = await db.query.articles.findFirst({
      where: and(eq(articles.lang, resolveLang(lang)), adjacentCondition),
      // (created_at, id) is a total order, so equal timestamps stay stable.
      orderBy: [
        previous ? desc(articles.createdAt) : asc(articles.createdAt),
        previous ? desc(articles.id) : asc(articles.id),
      ],
    });
  } catch {
    error = true;
  }

  return [article, error] as const;
}

export default class SQLite implements HoodDatabase {
  // Reference collections are immutable for the lifetime of a deployment
  // (the bundled database), so cache them per process. Views, articles,
  // careers and lookups by slug are never cached.
  private readonly statsCache = new Map<string, Array<InferSelectModel<typeof stats>>>();
  private readonly awardsCache = new Map<string, Array<InferSelectModel<typeof awards>>>();
  private readonly testimonialsCache = new Map<
    string,
    Array<InferSelectModel<typeof testimonials>>
  >();
  private readonly teamsCache = new Map<string, Array<TeamMember>>();
  private readonly servicesCache = new Map<string, Array<InferSelectModel<typeof services>>>();

  private async cachedList<T>(
    cache: Map<string, Array<T>>,
    key: string,
    load: () => Promise<Array<T> | undefined>,
  ): Promise<Array<T> | undefined> {
    const hit = cache.get(key);
    if (hit) return structuredClone(hit);

    const loaded = await load();
    // Stryker disable next-line ConditionalExpression: caching undefined would still miss the `if (hit)` check and reload next time
    if (loaded === undefined) return undefined;

    cache.set(key, structuredClone(loaded));
    return loaded;
  }

  async getStats(lang: Locale) {
    let error = false;
    const resolved = resolveLang(lang),
      statistics = await this.cachedList(this.statsCache, resolved, async () => {
        try {
          return await db.query.stats.findMany({ where: eq(stats.lang, resolved) });
        } catch (_) {
          error = true;
          return undefined;
        }
      });

    return [statistics ?? [], error] as const;
  }

  async getAwards() {
    let error = false;
    // Stryker disable next-line StringLiteral: the key is internal to awardsCache, which holds one collection
    const collection = await this.cachedList(this.awardsCache, "all", async () => {
      try {
        return await db.select().from(awards);
      } catch (_) {
        error = true;
        return undefined;
      }
    });

    return [collection ?? [], error] as const;
  }

  async getTestimonials(lang: Locale) {
    let error = false;
    const resolved = resolveLang(lang),
      collection = await this.cachedList(this.testimonialsCache, resolved, async () => {
        try {
          return await db.query.testimonials.findMany({ where: eq(testimonials.lang, resolved) });
        } catch (_) {
          error = true;
          return undefined;
        }
      });

    return [collection ?? [], error] as const;
  }

  async getTeams(lang: Locale) {
    let error = false;
    const resolved = resolveLang(lang),
      collection = await this.cachedList(this.teamsCache, resolved, async () => {
        try {
          // The table holds both locales per member, so resolve the requested
          // language here instead of filtering on a language column.
          const result = await db.select().from(team);
          return result.map((member) => ({
            id: member.id,
            job: member.job,
            image: member.image,
            name: resolved === "ar" ? member.nameAr : (member.nameEn ?? member.nameAr),
            bio: resolved === "ar" ? member.bioAr : (member.bioEn ?? member.bioAr),
          }));
        } catch (_) {
          error = true;
          return undefined;
        }
      });

    return [collection ?? [], error] as const;
  }

  async getServices(lang: Locale) {
    let error = false;
    const resolved = resolveLang(lang),
      collection = await this.cachedList(this.servicesCache, resolved, async () => {
        try {
          return await db.query.services.findMany({ where: eq(services.lang, resolved) });
        } catch (_) {
          error = true;
          return undefined;
        }
      });

    return [collection ?? [], error] as const;
  }

  async getService(lang: Locale, slug: string) {
    let service: InferSelectModel<typeof services> | undefined,
      error = false;

    try {
      service = await db.query.services.findFirst({
        where: and(eq(services.slug, slug || ""), eq(services.lang, resolveLang(lang))),
      });
    } catch (_) {
      error = true;
    }

    return [service, error] as const;
  }

  async getCareersCount(lang: Locale) {
    try {
      const [{ value }] = await db
        .select({ value: count() })
        .from(careers)
        .where(eq(careers.lang, resolveLang(lang)));

      return [value, false] as const;
    } catch {
      return [0, true] as const;
    }
  }

  async getCareers(lang: Locale, limit: number, offset: number) {
    try {
      const result = await db.query.careers.findMany({
        where: eq(careers.lang, resolveLang(lang)),
        limit,
        offset,
        orderBy: [desc(careers.id)],
      });

      return [result, false] as const;
    } catch {
      return [[], true] as readonly [Array<InferSelectModel<typeof careers>>, boolean];
    }
  }

  async getCareersPage(lang: Locale, page: number, pageSize: number) {
    try {
      // Count and page are read inside one transaction so a concurrent
      // insert cannot shift the page between the two queries.
      const result = db.transaction((tx) => {
        const [{ value: totalCount }] = tx
          .select({ value: count() })
          .from(careers)
          .where(eq(careers.lang, resolveLang(lang)))
          .all();
        const items = tx
          .select()
          .from(careers)
          .where(eq(careers.lang, resolveLang(lang)))
          .orderBy(desc(careers.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize)
          .all();

        return { items, totalCount: totalCount || 0 };
      });

      return [result, false] as const;
    } catch {
      return [
        { items: [], totalCount: 0 } as {
          items: Array<InferSelectModel<typeof careers>>;
          totalCount: number;
        },
        true,
      ] as const;
    }
  }

  async getArticleCount(lang: Locale) {
    try {
      const [{ value }] = await db
        .select({ value: count() })
        .from(articles)
        .where(eq(articles.lang, resolveLang(lang)));

      return [value || 0, false] as const;
    } catch {
      return [0, true] as const;
    }
  }

  async getArticles(lang: Locale, limit: number, offset: number) {
    try {
      const result = await db.query.articles.findMany({
        where: eq(articles.lang, resolveLang(lang)),
        orderBy: [desc(articles.createdAt), desc(articles.id)],
        limit,
        offset,
      });

      return [result, false] as const;
    } catch {
      return [[], true] as readonly [Array<InferSelectModel<typeof articles>>, boolean];
    }
  }

  async getArticlesPage(lang: Locale, page: number, pageSize: number) {
    try {
      const result = db.transaction((tx) => {
        const [{ value: totalCount }] = tx
          .select({ value: count() })
          .from(articles)
          .where(eq(articles.lang, resolveLang(lang)))
          .all();
        const items = tx
          .select()
          .from(articles)
          .where(eq(articles.lang, resolveLang(lang)))
          .orderBy(desc(articles.createdAt), desc(articles.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize)
          .all();

        return { items, totalCount: totalCount || 0 };
      });

      return [result, false] as const;
    } catch {
      return [
        { items: [], totalCount: 0 } as {
          items: Array<InferSelectModel<typeof articles>>;
          totalCount: number;
        },
        true,
      ] as const;
    }
  }

  async getArticle(lang: Locale, slug: string) {
    let article: ArticleWithAuthor | undefined,
      error = false;

    try {
      article = await db.query.articles.findFirst({
        where: and(eq(articles.slug, slug || ""), eq(articles.lang, resolveLang(lang))),
        with: {
          authorDetails: true,
        },
      });
    } catch (_) {
      error = true;
    }

    return [article, error] as const;
  }

  async getPrevArticle(lang: Locale, time: number, currentId?: number) {
    return findAdjacentArticle(lang, time, true, currentId);
  }

  async getNextArticle(lang: Locale, time: number, currentId?: number) {
    return findAdjacentArticle(lang, time, false, currentId);
  }

  async incrementArticleViews(id: number) {
    if (!dbWritable) {
      // Read-only bundle (e.g. serverless): serve the stored count instead
      // of failing the page load.
      return [null, false] as const;
    }

    for (let attempt = 0; ; attempt++) {
      try {
        const [updated] = await db
          .update(articles)
          .set({ views: sql`${articles.views} + 1` })
          .where(eq(articles.id, id))
          .returning({ views: articles.views });

        return [updated?.views ?? null, false] as const;
      } catch (error) {
        if (!isBusyError(error) || attempt === 2) {
          console.error("Failed to increment article views:", error);
          return [null, true] as const;
        }
        await delay(25 * (attempt + 1));
      }
    }
  }

  async getLegal(lang: Locale, slug: string) {
    let article: InferSelectModel<typeof legal> | undefined,
      error = false;

    try {
      article = await db.query.legal.findFirst({
        where: and(eq(legal.lang, resolveLang(lang)), eq(legal.slug, slug || "404")),
      });
    } catch (_) {
      error = true;
    }

    return [article, error] as const;
  }
}
