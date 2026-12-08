-- Align stats/services with the Drizzle schema: uniqueness is per
-- (label, lang), not per label alone, so both locales can share a label.
DROP TABLE IF EXISTS stats_new;
CREATE TABLE stats_new (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "label" TEXT NOT NULL,
  "icon" TEXT NOT NULL,
  "stat" INTEGER NOT NULL,
  "prefix" TEXT,
  "suffix" TEXT,
  "lang" TEXT NOT NULL DEFAULT 'en',
  UNIQUE("label", "lang")
);
INSERT INTO stats_new ("id", "label", "icon", "stat", "prefix", "suffix", "lang")
SELECT "id", "label", "icon", "stat", "prefix", "suffix", COALESCE("lang", 'en') FROM stats;
DROP TABLE stats;
ALTER TABLE stats_new RENAME TO stats;

DROP TABLE IF EXISTS services_new;
CREATE TABLE services_new (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "image" TEXT NOT NULL,
  "icon" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "overview" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "features" TEXT NOT NULL DEFAULT '',
  "process" TEXT NOT NULL DEFAULT '',
  "reasons" TEXT NOT NULL DEFAULT '',
  "faq" TEXT NOT NULL DEFAULT '',
  "slug" TEXT NOT NULL,
  "lang" TEXT NOT NULL DEFAULT 'en',
  UNIQUE("label", "lang")
);
INSERT INTO services_new ("id", "image", "icon", "label", "overview", "description", "features", "process", "reasons", "faq", "slug", "lang")
SELECT "id", "image", "icon", "label", "overview", "description", "features", "process", "reasons", "faq", "slug", COALESCE("lang", 'en') FROM services;
DROP TABLE services;
ALTER TABLE services_new RENAME TO services;

-- Indexes for the hot loader lookups (list pages, detail pages, prev/next).
CREATE INDEX IF NOT EXISTS idx_articles_lang_created_id ON articles("lang", "created_at" DESC, "id" DESC);
CREATE INDEX IF NOT EXISTS idx_articles_slug_lang ON articles("slug", "lang");
CREATE INDEX IF NOT EXISTS idx_careers_lang_id ON careers("lang", "id" DESC);
CREATE INDEX IF NOT EXISTS idx_services_slug_lang ON services("slug", "lang");
CREATE INDEX IF NOT EXISTS idx_legal_slug_lang ON legal("slug", "lang");
CREATE INDEX IF NOT EXISTS idx_testimonials_lang ON testimonials("lang");
