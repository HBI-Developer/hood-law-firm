import { and, asc, count, desc, eq, gt, type InferSelectModel, isNull, lt, or } from "drizzle-orm";
import { DEFAULT_BLOG_CATEGORY } from "~/constants";
import { db } from "~/databases/config.server";
import {
  articles,
  awards,
  blogCategories,
  careers,
  legal,
  services,
  stats,
  team,
  testimonials,
} from "~/databases/schema";
import type { ArticleWithCategory, HoodDatabase } from "./type";

/** The default feed includes uncategorized articles; specific feeds do not. */
function categoryFilter(category: number) {
  return category === Number(DEFAULT_BLOG_CATEGORY)
    ? or(eq(articles.category, category), isNull(articles.category))
    : eq(articles.category, category);
}

async function findAdjacentArticle(lang: Locale, time: number, previous: boolean) {
  let article: InferSelectModel<typeof articles> | undefined,
    error = false;

  try {
    article = await db.query.articles.findFirst({
      where: and(
        eq(articles.lang, lang || "ar"),
        previous ? lt(articles.createdAt, time) : gt(articles.createdAt, time),
      ),
      orderBy: [previous ? desc(articles.createdAt) : asc(articles.createdAt)],
    });
  } catch {
    error = true;
  }

  return [article, error] as const;
}

export default class SQLite implements HoodDatabase {
  async getStats(lang: Locale) {
    let statistics: Array<InferSelectModel<typeof stats>> = [],
      error = false;

    try {
      statistics = await db.query.stats.findMany({
        where: eq(stats.lang, lang || "en"),
      });
    } catch (_) {
      error = true;
    }

    return [statistics, error] as const;
  }

  async getAwards() {
    let collection: Array<InferSelectModel<typeof awards>> = [],
      error = false;

    try {
      collection = await db.select().from(awards);
    } catch (_) {
      error = true;
    }

    return [collection, error] as const;
  }

  async getTestimonials(lang: Locale) {
    let collection: Array<InferSelectModel<typeof testimonials>> = [],
      error = false;

    try {
      collection = await db.query.testimonials.findMany({
        where: eq(testimonials.lang, lang || "en"),
      });
    } catch (_) {
      error = true;
    }

    return [collection, error] as const;
  }

  async getTeams(lang: Locale) {
    let collection: Array<InferSelectModel<typeof team>> = [],
      error = false;

    try {
      collection = await db.query.team.findMany({
        where: eq(team.lang, lang),
      });
    } catch (_) {
      error = true;
    }

    return [collection, error] as const;
  }

  async getServices(lang: Locale) {
    let collection: Array<InferSelectModel<typeof services>> = [],
      error = false;

    try {
      collection = await db.query.services.findMany({
        where: eq(services.lang, lang || "en"),
      });
    } catch (_) {
      error = true;
    }

    return [collection, error] as const;
  }

  async getService(lang: Locale, slug: string) {
    let service: InferSelectModel<typeof services> | undefined,
      error = false;

    try {
      service = await db.query.services.findFirst({
        where: and(eq(services.slug, slug || ""), eq(services.lang, lang || "en")),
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
        .where(eq(careers.lang, lang));

      return [value, false] as const;
    } catch {
      return [0, true] as const;
    }
  }

  async getCareers(lang: Locale, limit: number, offset: number) {
    try {
      const result = await db.query.careers.findMany({
        where: eq(careers.lang, lang),
        limit,
        offset,
        orderBy: [desc(careers.id)],
      });

      return [result, false] as const;
    } catch {
      return [[], true] as readonly [Array<InferSelectModel<typeof careers>>, boolean];
    }
  }

  async getArticleCategories(_lang: Locale) {
    try {
      return [await db.select().from(blogCategories), false] as const;
    } catch {
      return [[], true] as readonly [Array<InferSelectModel<typeof blogCategories>>, boolean];
    }
  }

  async getArticleCount(lang: Locale, category: number) {
    try {
      const [{ value }] = await db
        .select({ value: count() })
        .from(articles)
        .where(and(eq(articles.lang, lang), categoryFilter(category)));

      return [value || 0, false] as const;
    } catch {
      return [0, true] as const;
    }
  }

  async getArticles(lang: Locale, category: number, limit: number, offset: number) {
    try {
      const result = await db.query.articles.findMany({
        where: and(eq(articles.lang, lang), categoryFilter(category)),
        with: {
          categoryDetails: true,
        },
        orderBy: [desc(articles.createdAt)],
        limit,
        offset,
      });

      return [result, false] as const;
    } catch {
      return [[], true] as readonly [Array<ArticleWithCategory>, boolean];
    }
  }

  async getArticle(lang: Locale, slug: string) {
    let article: ArticleWithCategory | undefined,
      error = false;

    try {
      article = await db.query.articles.findFirst({
        where: and(eq(articles.slug, slug || ""), eq(articles.lang, lang || "ar")),
        with: {
          categoryDetails: true,
        },
      });
    } catch (_) {
      error = true;
    }

    return [article, error] as const;
  }

  async getPrevArticle(lang: Locale, time: number) {
    return findAdjacentArticle(lang, time, true);
  }

  async getNextArticle(lang: Locale, time: number) {
    return findAdjacentArticle(lang, time, false);
  }

  async updateArticleViews(id: number, views: number) {
    try {
      await db.update(articles).set({ views: views }).where(eq(articles.id, id));
      return false;
    } catch {
      return true;
    }
  }

  async getLegal(lang: Locale, slug: string) {
    let article: InferSelectModel<typeof legal> | undefined,
      error = false;

    try {
      article = await db.query.legal.findFirst({
        where: and(eq(legal.lang, lang || "en"), eq(legal.slug, slug || "404")),
      });
    } catch (_) {
      error = true;
    }

    return [article, error] as const;
  }
}
