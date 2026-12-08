import { getTableName } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/sqlite-core";
import { describe, expect, it } from "vitest";
import { EXPECTED_DATABASE_VERSION } from "./migrationVersion.server";
import {
  articles,
  articlesRelations,
  awards,
  careers,
  legal,
  services,
  stats,
  team,
  testimonials,
} from "./schema";

describe("database schema", () => {
  it("pins the expected migration version", () => {
    expect(EXPECTED_DATABASE_VERSION).toBe(1);
  });

  it("names every table after its bundled SQLite table", () => {
    expect(getTableName(articles)).toBe("articles");
    expect(getTableName(awards)).toBe("awards");
    expect(getTableName(legal)).toBe("legal");
    expect(getTableName(careers)).toBe("careers");
    expect(getTableName(stats)).toBe("stats");
    expect(getTableName(services)).toBe("services");
    expect(getTableName(team)).toBe("team");
    expect(getTableName(testimonials)).toBe("testimonials");
  });

  it("exposes the expected columns, defaults and nullability for every table", () => {
    type Summary = [string, string, boolean, boolean, unknown];
    const INT = "SQLiteInteger",
      TEXT = "SQLiteText",
      summarize = (table: Parameters<typeof getTableConfig>[0]): Summary[] =>
        getTableConfig(table).columns.map((column) => [
          column.name,
          column.columnType,
          column.notNull,
          column.hasDefault,
          column.default,
        ]);

    expect(summarize(articles)).toEqual([
      ["id", INT, true, true, undefined],
      ["title", TEXT, true, false, undefined],
      ["image", TEXT, true, false, undefined],
      ["content", TEXT, true, false, undefined],
      ["slug", TEXT, true, false, undefined],
      ["lang", TEXT, true, true, "en"],
      ["created_at", INT, true, false, undefined],
      ["modified_at", INT, true, false, undefined],
      ["author", INT, false, false, undefined],
      ["views", INT, false, true, 0],
    ]);
    expect(summarize(awards)).toEqual([
      ["id", INT, true, true, undefined],
      ["name", TEXT, true, false, undefined],
      ["image", TEXT, true, false, undefined],
    ]);
    expect(summarize(legal)).toEqual([
      ["id", INT, true, true, undefined],
      ["title", TEXT, true, false, undefined],
      ["content", TEXT, true, false, undefined],
      ["slug", TEXT, true, false, undefined],
      ["lang", TEXT, true, true, "en"],
    ]);
    expect(summarize(careers)).toEqual([
      ["id", INT, true, true, undefined],
      ["lang", TEXT, true, true, "en"],
      ["title", TEXT, true, false, undefined],
      ["overview", TEXT, true, false, undefined],
      ["opportunities", INT, false, true, 0],
      ["type", INT, false, true, 1],
      ["deadline", INT, false, false, undefined],
      ["description", TEXT, true, false, undefined],
      ["requirements", TEXT, true, false, undefined],
      ["duties", TEXT, true, false, undefined],
      ["expectations", TEXT, true, false, undefined],
      ["experience", TEXT, true, false, undefined],
      ["notes", TEXT, false, false, undefined],
    ]);
    expect(summarize(stats)).toEqual([
      ["id", INT, true, true, undefined],
      ["label", TEXT, true, false, undefined],
      ["icon", TEXT, true, false, undefined],
      ["stat", INT, true, false, undefined],
      ["prefix", TEXT, false, false, undefined],
      ["suffix", TEXT, false, false, undefined],
      ["lang", TEXT, true, true, "en"],
    ]);
    expect(summarize(services)).toEqual([
      ["id", INT, true, true, undefined],
      ["image", TEXT, true, false, undefined],
      ["icon", TEXT, true, false, undefined],
      ["label", TEXT, true, false, undefined],
      ["overview", TEXT, true, false, undefined],
      ["description", TEXT, true, false, undefined],
      ["features", TEXT, true, false, undefined],
      ["process", TEXT, true, false, undefined],
      ["reasons", TEXT, true, false, undefined],
      ["faq", TEXT, true, false, undefined],
      ["slug", TEXT, true, false, undefined],
      ["lang", TEXT, true, true, "en"],
    ]);
    expect(summarize(team)).toEqual([
      ["id", INT, true, true, undefined],
      ["job", INT, true, false, undefined],
      ["name_ar", TEXT, true, false, undefined],
      ["name_en", TEXT, false, false, undefined],
      ["image", TEXT, true, false, undefined],
      ["bio_ar", TEXT, true, false, undefined],
      ["bio_en", TEXT, false, false, undefined],
    ]);
    expect(summarize(testimonials)).toEqual([
      ["id", INT, true, true, undefined],
      ["name", TEXT, true, false, undefined],
      ["position", TEXT, true, false, undefined],
      ["testimonial", TEXT, true, false, undefined],
      ["lang", TEXT, true, true, "en"],
    ]);
  });

  it("marks every id column as an auto-incrementing primary key", () => {
    for (const table of [articles, awards, legal, careers, stats, services, team, testimonials]) {
      const id = getTableConfig(table).columns.find((column) => column.name === "id");
      expect(id?.primary, getTableName(table)).toBe(true);
      expect(
        (id as unknown as { autoIncrement?: boolean } | undefined)?.autoIncrement,
        getTableName(table),
      ).toBe(true);
      const others = getTableConfig(table).columns.filter((column) => column.name !== "id");
      for (const column of others) {
        expect(column.primary, `${getTableName(table)}.${column.name}`).toBe(false);
      }
    }
  });

  it("keeps unique label+language indexes on localized tables", () => {
    expect(getTableConfig(stats).indexes.map((index) => index.config.name)).toContain(
      "stats_label_lang_unique",
    );
    expect(getTableConfig(services).indexes.map((index) => index.config.name)).toContain(
      "services_label_lang_unique",
    );
  });

  it("resolves the article author foreign key to the team table", () => {
    const foreignKeys = getTableConfig(articles).foreignKeys;

    expect(foreignKeys).toHaveLength(1);
    const reference = foreignKeys[0]?.reference();
    expect(reference?.foreignTable).toBe(team);
    expect(reference?.foreignColumns.map((column) => column.name)).toEqual(["id"]);
    expect(reference?.columns.map((column) => column.name)).toEqual(["author"]);
    expect(articlesRelations).toBeDefined();
  });
});
