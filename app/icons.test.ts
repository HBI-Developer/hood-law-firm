import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import collections from "./icons.json";

describe("offline icon collection", () => {
  it("stores explicit dimensions for every icon", () => {
    for (const [prefix, icons] of Object.entries(collections)) {
      for (const [name, icon] of Object.entries(icons)) {
        expect(icon.width, `${prefix}:${name} width`).toBeTypeOf("number");
        expect(icon.height, `${prefix}:${name} height`).toBeTypeOf("number");
      }
    }
  });

  it("keeps non-square logos proportional", () => {
    expect(collections.logos["whatsapp-icon"]).toMatchObject({ width: 256, height: 258 });
    expect(collections.logos.recaptcha).toMatchObject({ width: 256, height: 244 });
  });
});

/**
 * Every icon referenced from source must be bundled in icons.json.
 * Unbundled icons fall back to runtime fetches against api.iconify.design,
 * which the CSP `connect-src` blocks in production — the icon renders
 * blank and the console logs violations (found by the monkey suite on the
 * 404 page, whose arrow icons were never added to STATIC_ICONS).
 * Regenerate with `pnpm icons` after adding icons to the UI.
 */
const KNOWN_PREFIXES = new Set([
  "fluent-mdl2",
  "heroicons",
  "hugeicons",
  "logos",
  "lucide",
  "mdi",
  "ph",
  "ri",
  "solar",
  "temaki",
  "uix",
]);

const bundled = new Set<string>();
for (const [prefix, icons] of Object.entries(collections)) {
  for (const name of Object.keys(icons)) bundled.add(`${prefix}:${name}`);
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) return [];
    return [fullPath];
  });
}

describe("bundled icons", () => {
  it("bundles every icon referenced from source", () => {
    const appDir = path.join(process.cwd(), "app");
    const used = new Map<string, string>();

    for (const file of sourceFiles(appDir)) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/["']([a-z][a-z0-9-]*):([a-z0-9-]+)["']/g)) {
        const [, prefix, name] = match;
        if (!KNOWN_PREFIXES.has(prefix)) continue;
        const icon = `${prefix}:${name}`;
        if (!used.has(icon)) used.set(icon, path.relative(appDir, file));
      }
    }

    const missing = [...used.entries()]
      .filter(([icon]) => !bundled.has(icon))
      .map(([icon, file]) => `${icon} (in ${file})`)
      .sort();

    expect(
      missing,
      "icons used in source but missing from app/icons.json — run `pnpm icons`",
    ).toEqual([]);
  });
});
