import { z } from "zod";

/**
 * Invisible format characters (zero-width space, word joiner, BOM) carry no
 * visible content, so they are stripped before any length/content check —
 * otherwise "  ", "\u00a0" or "\u200b" would satisfy a bare min-length rule.
 * ZWNJ/ZWJ (\u200C/\u200D) are kept: they are legitimate inside Arabic and
 * Persian names and emoji sequences.
 */
const INVISIBLE_CHARS = /[\u200B\u2060\uFEFF]/g;
/** Unicode bidi controls can visually reorder text; never valid in a field. */
// Stryker disable next-line StringLiteral: the pattern is a character class, not a literal compared in tests
const BIDI_CONTROLS = /[\u202A-\u202E\u2066-\u2069]/;
const LETTER = /\p{L}/u;

function hasDisallowedChars(value: string, allowLineBreaks = false): boolean {
  for (const ch of value) {
    if (ch === "\u200C" || ch === "\u200D") continue;
    if (BIDI_CONTROLS.test(ch) || /\p{Cf}/u.test(ch)) return true;
    if (/\p{Cc}/u.test(ch) && !(allowLineBreaks && (ch === "\n" || ch === "\t"))) return true;
  }
  return false;
}

/** Collapse every kind of grapheme spacing (incl. NBSP/ideographic space) to one ASCII space. */
function normalizeSingleLine(value: string): string {
  return value.normalize("NFC").replace(INVISIBLE_CHARS, "").replace(/\s+/gu, " ").trim();
}

/** Trim a free-text body while keeping its internal line breaks intact. */
function normalizeMessage(value: string): string {
  return value.normalize("NFC").replace(INVISIBLE_CHARS, "").replace(/\r\n?/g, "\n").trim();
}

export const recaptchaField = z
  .string({ message: "recaptcha_required" })
  .transform((value) => value.replace(INVISIBLE_CHARS, "").trim())
  .pipe(
    z
      .string()
      .min(1, { message: "recaptcha_required" })
      .max(8192, { message: "recaptcha_required" }),
  );

/**
 * Shared name rule for both forms. Normalization happens before checks, so
 * whitespace-only ("  "), invisible-only and control-character inputs fail,
 * and length limits apply to the cleaned value that will actually be sent.
 */
export const nameField = z
  .string({ message: "invalid_value" })
  .transform(normalizeSingleLine)
  .pipe(
    z
      .string()
      .min(1, { message: "field_required" })
      .min(2, { message: "too_short_name" })
      .max(256, { message: "too_long_name" })
      .refine((value) => LETTER.test(value), { message: "invalid_name" })
      .refine((value) => !hasDisallowedChars(value), { message: "invalid_name" }),
  );

export const emailField = z
  .string({ message: "invalid_value" })
  .transform(normalizeSingleLine)
  .pipe(
    z
      .string()
      .min(1, { message: "field_required" })
      .max(254, { message: "email_too_long" })
      .and(z.email({ message: "invalid_email" })),
  );

/** Consultation message: trimmed length governs, line breaks are preserved. */
export const messageField = z
  .string({ message: "invalid_value" })
  .transform(normalizeMessage)
  .pipe(
    z
      .string()
      .min(1, { message: "field_required" })
      .min(10, { message: "message_too_short" })
      .max(5000, { message: "message_too_long" })
      .refine((value) => !hasDisallowedChars(value, true), { message: "invalid_message" }),
  );

/** Contact-form subject (a service slug from the select; tampered values are trimmed/bounded). */
export const subjectField = z
  .string({ message: "invalid_value" })
  .transform(normalizeSingleLine)
  .pipe(
    z
      .string()
      .min(1, { message: "field_required" })
      .max(100, { message: "invalid_value" })
      .refine((value) => !hasDisallowedChars(value), { message: "invalid_value" }),
  );

/**
 * Optional cover letter: whitespace-only input becomes "not supplied".
 * The union keeps `undefined` in the *input* type (a bare transform would
 * type the field as a required string and break the form's control typing).
 */
export const coverLetterField = z
  .union([
    z.undefined(),
    z
      .string({ message: "invalid_value" })
      .transform((value) => {
        const normalized = normalizeMessage(value);
        return normalized === "" ? undefined : normalized;
      })
      .pipe(
        z
          .string()
          .max(10000, { message: "message_too_long" })
          .refine((value) => !hasDisallowedChars(value, true), { message: "invalid_message" })
          .optional(),
      ),
  ])
  .optional();

/**
 * Client-side phone rule. Deliberately format-only (E.164 shape): the strict
 * libphonenumber check lives server-side in validation.server.ts so the
 * ~200 kB metadata table is not shipped in the client bundle of every page
 * (constants.ts is imported app-wide). PhoneInput already emits E.164.
 */
export const phoneField = z.preprocess(
  (val) => (val === undefined ? "" : val),
  z
    .string()
    .min(1, { message: "field_required" })
    .refine((val) => /^\+[1-9]\d{6,14}$/.test(val), {
      message: "invalid_phone",
    }),
);
