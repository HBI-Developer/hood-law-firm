/**
 * Parse a route page parameter strictly: digits only, safe integer, >= 1.
 * Returns null for anything else so loaders can redirect to the index page.
 */
export default function parsePageParam(value: string | undefined): number | null {
  const raw = value ?? "1";
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}
