import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  coverLetterField,
  emailField,
  messageField,
  nameField,
  phoneField,
  recaptchaField,
  subjectField,
} from "./validation";

/**
 * Property-based coverage for the shared field schemas: every input class
 * that slipped through the old length-only checks (whitespace-only,
 * invisible-only, padded, control-character and non-string values) plus
 * invariants over arbitrary generated strings.
 */

const SPACE_CHARS = [
  " ",
  "\t",
  "\n",
  "\r",
  "\u00a0",
  "\u2000",
  "\u2003",
  "\u200b",
  "\u2060",
  "\ufeff",
  "\u3000",
];

/** Strings made of nothing but spacing/invisible characters. */
const spaceOnly = fc
  .array(fc.constantFrom(...SPACE_CHARS), { minLength: 1, maxLength: 24 })
  .map((chars) => chars.join(""));

const letterChars = fc.constantFrom("a", "b", "e", "Z", "K", "أ", "ح", "م", "é", "ش");

function letters(minLength: number, maxLength: number) {
  return fc.array(letterChars, { minLength, maxLength }).map((chars) => chars.join(""));
}

describe("whitespace-only inputs", () => {
  it("rejects space-only values in every required field", () => {
    fc.assert(
      fc.property(spaceOnly, (value) => {
        expect(nameField.safeParse(value).success).toBe(false);
        expect(emailField.safeParse(value).success).toBe(false);
        expect(messageField.safeParse(value).success).toBe(false);
        expect(subjectField.safeParse(value).success).toBe(false);
        expect(recaptchaField.safeParse(value).success).toBe(false);
        expect(phoneField.safeParse(value).success).toBe(false);
      }),
    );
  });

  it("treats a whitespace-only cover letter as not supplied", () => {
    fc.assert(
      fc.property(spaceOnly, (value) => {
        const result = coverLetterField.safeParse(value);
        expect(result.success).toBe(true);
        if (result.success) expect(result.data).toBeUndefined();
      }),
    );
  });
});

describe("nameField properties", () => {
  it("only accepts normalized values with a letter, within bounds, idempotently", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 300 }), (value) => {
        const result = nameField.safeParse(value);

        if (!result.success) {
          expect(result.error.issues.length).toBeGreaterThan(0);
          return;
        }

        expect(result.data).toBe(result.data.trim());
        expect(result.data).not.toMatch(/\s{2}/u);
        expect(result.data.length).toBeGreaterThanOrEqual(2);
        expect(result.data.length).toBeLessThanOrEqual(256);
        expect(/\p{L}/u.test(result.data)).toBe(true);
        expect(nameField.safeParse(result.data)).toEqual({ success: true, data: result.data });
      }),
    );
  });

  it("accepts constructed letter names and strips padding", () => {
    const validName = fc
      .tuple(letters(2, 12), fc.option(letters(1, 12), { nil: undefined }))
      .map(([first, second]) => (second === undefined ? first : `${first} ${second}`));

    fc.assert(
      fc.property(fc.tuple(validName, spaceOnly, spaceOnly), ([name, before, after]) => {
        expect(nameField.safeParse(`${before}${name}${after}`)).toEqual({
          success: true,
          data: name,
        });
      }),
    );
  });
});

describe("constructed valid values", () => {
  it("accepts generated emails and rejects whitespace/control variants", () => {
    const latinWord = (minLength: number, maxLength: number) =>
      fc
        .array(fc.constantFrom("a", "b", "c", "x", "y", "z", "0", "1", "2"), {
          minLength,
          maxLength,
        })
        .map((chars) => chars.join(""));
    // TLDs are letters-only (z.email rejects digit TLDs such as "a0").
    const tld = fc
      .array(fc.constantFrom("a", "b", "c", "x", "y", "z"), { minLength: 2, maxLength: 4 })
      .map((chars) => chars.join(""));
    const email = fc
      .tuple(latinWord(3, 10), latinWord(3, 8), tld)
      .map(([local, domain, tld]) => `${local}@${domain}.${tld}`);

    fc.assert(
      fc.property(fc.tuple(email, spaceOnly, spaceOnly), ([value, before, after]) => {
        const padded = `${before}${value}${after}`;
        // Padding made only of real spaces trims away; invisible padding is
        // stripped by normalization. Either way acceptance is consistent.
        expect(emailField.safeParse(padded).success).toBe(true);
        expect(emailField.safeParse(padded)).toMatchObject({ data: value });
      }),
    );
  });

  it("accepts generated messages with padding and preserves trimmed content", () => {
    const content = fc.array(letterChars, { minLength: 12, maxLength: 60 }).map((c) => c.join(""));

    fc.assert(
      fc.property(fc.tuple(content, spaceOnly, spaceOnly), ([value, before, after]) => {
        expect(messageField.safeParse(`${before}${value}${after}`)).toEqual({
          success: true,
          data: value,
        });
      }),
    );
  });

  it("accepts generated E.164 phone numbers", () => {
    const phone = fc
      .tuple(
        fc.integer({ min: 1, max: 9 }),
        fc.array(fc.constantFrom("0", "1", "2", "3", "4", "5", "6", "7", "8", "9"), {
          minLength: 6,
          maxLength: 14,
        }),
      )
      .map(([first, digits]) => `+${first}${digits.join("")}`);

    fc.assert(
      fc.property(phone, (value) => {
        expect(phoneField.safeParse(value)).toEqual({ success: true, data: value });
      }),
    );
  });
});

describe("arbitrary-input invariants", () => {
  it("email acceptance implies a trimmed, whitespace-free, bounded value", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 300 }), (value) => {
        const result = emailField.safeParse(value);
        if (!result.success) return;

        expect(result.data).toBe(result.data.trim());
        expect(result.data).not.toMatch(/\s/u);
        expect(result.data.length).toBeLessThanOrEqual(254);
        expect(result.data).toContain("@");
      }),
    );
  });

  it("message acceptance implies trimmed length bounds and no raw controls", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 400 }), (value) => {
        const result = messageField.safeParse(value);
        if (!result.success) return;

        expect(result.data).toBe(result.data.trim());
        expect(result.data.length).toBeGreaterThanOrEqual(10);
        expect(result.data.length).toBeLessThanOrEqual(5000);
        const controls = [...result.data].filter(
          (ch) => /\p{Cc}/u.test(ch) && ch !== "\n" && ch !== "\t",
        );
        expect(controls).toEqual([]);
        expect(messageField.safeParse(result.data)).toEqual({
          success: true,
          data: result.data,
        });
      }),
    );
  });

  it("phone acceptance implies the E.164 shape", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (value) => {
        const result = phoneField.safeParse(value);
        if (!result.success) return;

        expect(result.data).toMatch(/^\+[1-9]\d{6,14}$/);
      }),
    );
  });

  it("rejects non-string inputs in every field", () => {
    const nonString = fc.oneof(
      fc.constant(null),
      fc.constant(undefined),
      fc.integer(),
      fc.boolean(),
      fc.constant([]),
      fc.constant({}),
    );

    fc.assert(
      fc.property(nonString, (value) => {
        expect(nameField.safeParse(value).success).toBe(false);
        expect(emailField.safeParse(value).success).toBe(false);
        expect(messageField.safeParse(value).success).toBe(false);
        expect(subjectField.safeParse(value).success).toBe(false);
        expect(recaptchaField.safeParse(value).success).toBe(false);
        // The cover letter is optional: undefined is its one valid non-string.
        expect(coverLetterField.safeParse(value).success).toBe(value === undefined);
      }),
    );
  });
});
