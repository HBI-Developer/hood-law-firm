import { createHash, randomBytes } from "node:crypto";
import { CRITICAL_CSS } from "./critical-css";

/** sha256 (base64) of the inlined critical CSS, for CSP style-src-elem. */
// Stryker disable next-line StringLiteral: "sha256" is the algorithm name createHash requires
export const CSP_STYLE_HASH = createHash("sha256").update(CRITICAL_CSS).digest("base64");

export function createCspNonce(): string {
  return randomBytes(16).toString("base64");
}

/**
 * Builds the enforced CSP. Inline framework scripts carry a per-request nonce
 * (loader data varies per page, so hashes are impossible there); the static
 * critical stylesheet is pinned by hash. Style *attributes* keep
 * 'unsafe-inline' (dynamic values: progress bar width, CMS mark colors) while
 * style *elements* are restricted to self + the hashed critical block.
 * When the nonce is missing (error boundary path), fall back to
 * 'unsafe-inline' without 'strict-dynamic' (which would make browsers
 * ignore 'unsafe-inline') so error pages still hydrate/render styled.
 */
/**
 * Hashes of library-injected <style> elements (content is static until the
 * library upgrades, at which point the CSP probe/tests surface a violation):
 * - sha256("") — transient empty style element
 * - react-aria-pressable-style (@react-aria/interactions)
 * - sonner <Toaster> stylesheet (sonner package)
 */
const LIB_STYLE_HASHES = [
  "47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=",
  "StEaX+se6YS7pqjzrzMIA0KaX9zF/8zAhvQXZAe5epY=",
  "38RhXrc7EdReTKsOm23ZPOCUgniTUUcjky8QOOrQx6o=",
];

/**
 * Dev-server policy (Vite injects styles/scripts inline in dev, and React
 * Router's dev critical-CSS lifecycle interacts badly with strict element
 * policies). Production never uses this.
 */
const DEV_POLICY =
  "default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com https://plus.unsplash.com https://purecatamphetamine.github.io https://api.qrserver.com; font-src 'self'; connect-src 'self' https://ipapi.co https://www.google.com; frame-src https://www.google.com https://maps.google.com https://archive.org https://drive.google.com; media-src 'self' https://ftp.osuosl.org https://archive.org https://*.archive.org https://drive.usercontent.google.com https://drive.google.com";

export function buildContentSecurityPolicy(
  nonce: string | null,
  styleHash: string | null,
  isDev: boolean = process.env.NODE_ENV !== "production",
): string {
  if (isDev) return DEV_POLICY;
  // Dev policies returned above, so only production reaches this point:
  // production bundles omit 'unsafe-eval' entirely, and style elements are
  // limited to linked stylesheets plus hashed library/critical elements.
  const scriptSrc = [
    "'self'",
    nonce ? `'nonce-${nonce}'` : "'unsafe-inline'",
    // Without a nonce the fallback relies on 'unsafe-inline', which
    // 'strict-dynamic' would make CSP3 browsers ignore.
    ...(nonce ? ["'strict-dynamic'"] : []),
    "https://www.google.com",
    "https://www.gstatic.com",
  ].join(" ");
  const styleElemSrc = [
    "'self'",
    ...(!styleHash ? ["'unsafe-inline'"] : [`'sha256-${styleHash}'`]),
    ...LIB_STYLE_HASHES.map((h) => `'sha256-${h}'`),
  ].join(" ");

  return [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self'",
    `style-src-elem ${styleElemSrc}`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: https://images.unsplash.com https://plus.unsplash.com https://purecatamphetamine.github.io https://api.qrserver.com",
    "font-src 'self'",
    "connect-src 'self' https://ipapi.co https://www.google.com",
    "frame-src https://www.google.com https://maps.google.com https://archive.org https://drive.google.com",
    "media-src 'self' https://ftp.osuosl.org https://archive.org https://*.archive.org https://drive.usercontent.google.com https://drive.google.com",
  ].join("; ");
}
