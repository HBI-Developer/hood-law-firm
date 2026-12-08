import { relations } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const articles = sqliteTable("articles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  image: text("image").notNull(),
  content: text("content").notNull(),
  slug: text("slug").notNull(),
  lang: text("lang").notNull().default("en"),
  createdAt: integer("created_at").notNull(),
  modifiedAt: integer("modified_at").notNull(),
  author: integer("author").references(() => team.id),
  views: integer("views").default(0),
});

export const awards = sqliteTable("awards", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  image: text("image").notNull(),
});

export const legal = sqliteTable("legal", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  slug: text("slug").notNull(),
  lang: text("lang").notNull().default("en"),
});

export const careers = sqliteTable("careers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  lang: text("lang").notNull().default("en"),
  title: text("title").notNull(),
  overview: text("overview").notNull(),
  // The bundled database declares these columns nullable with defaults;
  // keep the Drizzle schema aligned with the stored DDL.
  opportunities: integer("opportunities").default(0),
  type: integer("type").default(1),
  deadline: integer("deadline"),
  description: text("description").notNull(),
  requirements: text("requirements").notNull(),
  duties: text("duties").notNull(),
  expectations: text("expectations").notNull(),
  experience: text("experience").notNull(),
  notes: text("notes"),
});

export const stats = sqliteTable(
  "stats",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    label: text("label").notNull(),
    icon: text("icon").notNull(),
    stat: integer("stat").notNull(),
    prefix: text("prefix"),
    suffix: text("suffix"),
    lang: text("lang").notNull().default("en"),
  },
  (table) => [uniqueIndex("stats_label_lang_unique").on(table.label, table.lang)],
);

export const services = sqliteTable(
  "services",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    image: text("image").notNull(),
    icon: text("icon").notNull(),
    label: text("label").notNull(),
    overview: text("overview").notNull(),
    description: text("description").notNull(),
    features: text("features").notNull(),
    process: text("process").notNull(),
    reasons: text("reasons").notNull(),
    faq: text("faq").notNull(),
    slug: text("slug").notNull(),
    lang: text("lang").notNull().default("en"),
  },
  (table) => [uniqueIndex("services_label_lang_unique").on(table.label, table.lang)],
);

export const team = sqliteTable("team", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  job: integer("job").notNull(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en"),
  image: text("image").notNull(),
  // Legacy DDL declares INTEGER, but the stored bios are text.
  bioAr: text("bio_ar").notNull(),
  bioEn: text("bio_en"),
});

export const testimonials = sqliteTable("testimonials", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  position: text("position").notNull(),
  testimonial: text("testimonial").notNull(),
  lang: text("lang").notNull().default("en"),
});

// Stryker disable ArrowFunction, ObjectLiteral: relations() throws at runtime without the callback/config
export const articlesRelations = relations(articles, ({ one }) => ({
  authorDetails: one(team, {
    fields: [articles.author],
    references: [team.id],
  }),
}));
// Stryker restore ArrowFunction, ObjectLiteral
