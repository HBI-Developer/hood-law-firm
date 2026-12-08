import type { InferSelectModel } from "drizzle-orm";
import type {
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

export interface ArticleWithAuthor extends InferSelectModel<typeof articles> {
  authorDetails?: InferSelectModel<typeof team> | null;
}

export interface HoodDatabase {
  getStats(lang: Locale): Promise<readonly [Array<InferSelectModel<typeof stats>>, boolean]>;

  getAwards(): Promise<readonly [Array<InferSelectModel<typeof awards>>, boolean]>;

  getTestimonials(
    lang: Locale,
  ): Promise<readonly [Array<InferSelectModel<typeof testimonials>>, boolean]>;

  getTeams(lang: Locale): Promise<readonly [Array<TeamMember>, boolean]>;

  getServices(lang: Locale): Promise<readonly [Array<InferSelectModel<typeof services>>, boolean]>;

  getService(
    lang: Locale,
    slug: string,
  ): Promise<readonly [InferSelectModel<typeof services> | undefined, boolean]>;

  getCareersCount(lang: Locale): Promise<readonly [number, boolean]>;

  getCareers(
    lang: Locale,
    limit: number,
    offset: number,
  ): Promise<readonly [Array<InferSelectModel<typeof careers>>, boolean]>;

  getArticleCount(lang: Locale): Promise<readonly [number, boolean]>;

  getArticles(
    lang: Locale,
    limit: number,
    offset: number,
  ): Promise<readonly [Array<InferSelectModel<typeof articles>>, boolean]>;

  getArticlesPage(
    lang: Locale,
    page: number,
    pageSize: number,
  ): Promise<
    readonly [{ items: Array<InferSelectModel<typeof articles>>; totalCount: number }, boolean]
  >;

  getCareersPage(
    lang: Locale,
    page: number,
    pageSize: number,
  ): Promise<
    readonly [{ items: Array<InferSelectModel<typeof careers>>; totalCount: number }, boolean]
  >;

  getArticle(
    lang: Locale,
    slug: string,
  ): Promise<readonly [ArticleWithAuthor | undefined, boolean]>;

  getPrevArticle(
    lang: Locale,
    time: number,
    currentId?: number,
  ): Promise<readonly [InferSelectModel<typeof articles> | undefined, boolean]>;

  getNextArticle(
    lang: Locale,
    time: number,
    currentId?: number,
  ): Promise<readonly [InferSelectModel<typeof articles> | undefined, boolean]>;

  incrementArticleViews(id: number): Promise<readonly [number | null, boolean]>;

  getLegal(
    lang: Locale,
    slug: string,
  ): Promise<readonly [InferSelectModel<typeof legal> | undefined, boolean]>;
}
