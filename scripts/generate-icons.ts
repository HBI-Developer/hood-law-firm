import { writeFileSync } from "node:fs";
import fluentMdl2 from "@iconify-json/fluent-mdl2/icons.json";
import heroicons from "@iconify-json/heroicons/icons.json";
import hugeicons from "@iconify-json/hugeicons/icons.json";
import logos from "@iconify-json/logos/icons.json";
import lucide from "@iconify-json/lucide/icons.json";
import mdi from "@iconify-json/mdi/icons.json";
import ph from "@iconify-json/ph/icons.json";
import ri from "@iconify-json/ri/icons.json";
import solar from "@iconify-json/solar/icons.json";
import temaki from "@iconify-json/temaki/icons.json";
import uix from "@iconify-json/uix/icons.json";
import Database from "better-sqlite3";

type IconData = { body?: string; width?: number; height?: number; parent?: string };
type IconSet = {
  width?: number;
  height?: number;
  icons?: Record<string, IconData>;
  aliases?: Record<string, IconData>;
};

const iconSets: Record<string, IconSet> = {
  "fluent-mdl2": fluentMdl2,
  heroicons,
  hugeicons,
  logos,
  lucide,
  mdi,
  ph,
  ri,
  solar,
  temaki,
  uix,
};

/**
 * Regenerate the offline Iconify collection with `pnpm icons`.
 * Add new icon names to STATIC_ICONS when introducing them in the UI; icons
 * stored in the database are discovered automatically.
 */
const STATIC_ICONS = [
  "fluent-mdl2:touch",
  "heroicons:arrow-path",
  "heroicons:arrow-path-16-solid",
  "heroicons:briefcase",
  "heroicons:calendar",
  "heroicons:check-circle",
  "heroicons:chevron-left",
  "heroicons:chevron-right",
  "heroicons:clock",
  "heroicons:cloud-arrow-up",
  "heroicons:document-check",
  "heroicons:exclamation-triangle",
  "heroicons:pause-16-solid",
  "heroicons:play-16-solid",
  "heroicons:play-circle-16-solid",
  "heroicons:speaker-wave-16-solid",
  "heroicons:speaker-x-mark-16-solid",
  "heroicons:user-group",
  "heroicons:x-mark",
  "heroicons:x-mark-16-solid",
  "hugeicons:briefcase-02",
  "hugeicons:property-view",
  "logos:recaptcha",
  "logos:whatsapp-icon",
  "lucide:arrow-left",
  "lucide:arrow-right",
  "lucide:calendar",
  "lucide:chevron-left",
  "lucide:chevron-right",
  "lucide:clock",
  "lucide:eye",
  "lucide:languages",
  "lucide:mail",
  "lucide:map-pin",
  "lucide:menu",
  "lucide:phone",
  "lucide:send",
  "lucide:shield-check",
  "lucide:target",
  "lucide:user-star",
  "lucide:x",
  "mdi:alert-circle-outline",
  "mdi:arrow-right",
  "mdi:chevron-down",
  "mdi:chevron-left",
  "mdi:close",
  "mdi:file-search-outline",
  "mdi:gavel",
  "mdi:information-variant",
  "mdi:phone-outline",
  "mdi:refresh",
  "ph:bag-simple-fill",
  "ph:scroll-light",
  "ri:double-quotes-l",
  "ri:facebook-fill",
  "ri:instagram-line",
  "ri:linkedin-fill",
  "ri:twitter-x-fill",
  "solar:alt-arrow-down-bold-duotone",
  "solar:arrow-left-linear",
  "solar:box-minimalistic-linear",
  "solar:check-circle-bold-duotone",
  "solar:danger-bold-duotone",
  "solar:danger-triangle-bold-duotone",
  "solar:letter-opened-bold-duotone",
  "solar:map-point-wave-bold-duotone",
  "solar:refresh-linear",
  "solar:restart-bold",
  "solar:restart-bold-duotone",
  "solar:users-group-two-rounded-linear",
  "temaki:lawyer",
  "uix:blog-author",
];

const icons = new Set(STATIC_ICONS),
  db = new Database("app/databases/hoodbinadel", { readonly: true }),
  tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
    name: string;
  }[];

const sets = new Set(STATIC_ICONS.map((icon) => icon.split(":")[0]));

for (const { name } of tables) {
  const rows = db.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[];

  for (const row of rows) {
    for (const value of Object.values(row)) {
      if (typeof value !== "string") continue;

      // Service features/reasons store icons inside JSON text columns.
      for (const match of value.matchAll(/\b([a-z][a-z0-9-]*):([a-z0-9-]+)\b/g)) {
        if (sets.has(match[1])) icons.add(`${match[1]}:${match[2]}`);
      }
    }
  }
}
db.close();

const collections: Record<string, Record<string, unknown>> = {};

for (const icon of icons) {
  const [prefix, name] = icon.split(":"),
    data = iconSets[prefix],
    entry = data?.icons?.[name] ?? data?.aliases?.[name];

  if (!entry) throw new Error(`Icon not found in @iconify-json/${prefix}: ${name}`);
  collections[prefix] ??= {};
  // Iconify needs both dimensions: icon-only `height` with the collection's
  // default `width` produces a badly squashed viewBox (e.g. WhatsApp).
  collections[prefix][name] = {
    ...entry,
    width: entry.width ?? data?.width ?? 24,
    height: entry.height ?? data?.height ?? 24,
  };
}

writeFileSync("app/icons.json", `${JSON.stringify(collections, null, 2)}\n`);
console.log(
  `Wrote ${icons.size} icons from ${Object.keys(collections).length} sets to app/icons.json`,
);
