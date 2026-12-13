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

function messages(result: { success: boolean; error?: { issues: Array<{ message: string }> } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe("shared form fields", () => {
  it("keeps the name length rules", () => {
    expect(nameField.safeParse("a").success).toBe(false);
    expect(nameField.safeParse("Ahmed").success).toBe(true);
  });

  it("enforces the exact name boundaries and codes", () => {
    expect(messages(nameField.safeParse(""))).toContain("field_required");
    expect(messages(nameField.safeParse("a"))).toContain("too_short_name");
    expect(nameField.safeParse("Ab").success).toBe(true);
    expect(nameField.safeParse("A".repeat(256)).success).toBe(true);
    expect(messages(nameField.safeParse("A".repeat(257)))).toEqual(["too_long_name"]);
  });

  it("keeps the email rule", () => {
    expect(emailField.safeParse("not-an-email").success).toBe(false);
    expect(emailField.safeParse("user@example.com").success).toBe(true);
  });

  it("reports the exact email codes", () => {
    expect(messages(emailField.safeParse(""))).toContain("field_required");
    expect(messages(emailField.safeParse("not-an-email"))).toContain("invalid_email");
  });

  it("treats a missing phone as required", () => {
    const result = phoneField.safeParse(undefined);

    expect(result.success).toBe(false);
    expect(messages(result)).toContain("field_required");
  });

  it("reports an empty phone as required", () => {
    const result = phoneField.safeParse("");

    expect(result.success).toBe(false);
    expect(messages(result)).toContain("field_required");
  });

  it("accepts valid numbers and reports invalid ones", () => {
    expect(phoneField.safeParse("+14155552671").success).toBe(true);
    expect(phoneField.safeParse("+249110130094").success).toBe(true);
    expect(messages(phoneField.safeParse("not-a-phone"))).toEqual(["invalid_phone"]);
  });

  it("enforces the exact E.164 shape: anchors, leading digit and digit count", () => {
    // Shortest and longest shapes the format-only rule accepts.
    expect(phoneField.safeParse("+1234567").success).toBe(true);
    expect(phoneField.safeParse("+123456789012345").success).toBe(true);

    // One digit short / one digit over.
    expect(messages(phoneField.safeParse("+123456"))).toEqual(["invalid_phone"]);
    expect(messages(phoneField.safeParse("+1234567890123456"))).toEqual(["invalid_phone"]);

    // First digit after + must be 1-9; the + is mandatory.
    expect(messages(phoneField.safeParse("+01234567"))).toEqual(["invalid_phone"]);
    expect(messages(phoneField.safeParse("14155552671"))).toEqual(["invalid_phone"]);

    // Anchors: surrounding junk must not sneak past the shape check.
    expect(messages(phoneField.safeParse(" +14155552671"))).toEqual(["invalid_phone"]);
    expect(messages(phoneField.safeParse("+14155552671 "))).toEqual(["invalid_phone"]);
    expect(messages(phoneField.safeParse("+14155552671abc"))).toEqual(["invalid_phone"]);
    expect(messages(phoneField.safeParse("x+14155552671"))).toEqual(["invalid_phone"]);
  });
});

describe("hardened field inputs", () => {
  it.each(["  ", " \t\n ", "\u00a0\u2003", "\u200b", "\u200b \u2060", "\ufeff"])(
    "rejects whitespace/invisible-only name %j",
    (value) => {
      expect(nameField.safeParse(value).success).toBe(false);
    },
  );

  it("trims and collapses names, keeping Arabic and hyphenated names valid", () => {
    expect(nameField.safeParse("  Ahmed   Ali ")).toEqual({ success: true, data: "Ahmed Ali" });
    expect(nameField.safeParse("  أحمد  علي ")).toEqual({ success: true, data: "أحمد علي" });
    expect(nameField.safeParse("O'Brien-Smith").success).toBe(true);
    expect(nameField.safeParse("علی\u200cرضا").success).toBe(true);
  });

  it("rejects letter-free and bidi/control names", () => {
    expect(messages(nameField.safeParse("12"))).toContain("invalid_name");
    expect(messages(nameField.safeParse("!!"))).toContain("invalid_name");
    expect(nameField.safeParse("a\u202e").success).toBe(false);
    expect(nameField.safeParse("a\u0000b").success).toBe(false);
  });

  it("trims emails and rejects whitespace-only values", () => {
    expect(emailField.safeParse("  user@example.com ")).toEqual({
      success: true,
      data: "user@example.com",
    });
    expect(emailField.safeParse("   ").success).toBe(false);
    expect(emailField.safeParse("us er@example.com").success).toBe(false);
  });

  it("measures message length after trimming and preserves line breaks", () => {
    expect(messageField.safeParse(" ".repeat(20)).success).toBe(false);
    expect(messages(messageField.safeParse("          "))).toContain("field_required");
    expect(messages(messageField.safeParse("  short  "))).toContain("message_too_short");
    expect(messageField.safeParse("  Please help\nwith my case.  ")).toEqual({
      success: true,
      data: "Please help\nwith my case.",
    });
    // Tabs are legitimate message whitespace, like line breaks.
    expect(messageField.safeParse("Please\thelp with my case.")).toEqual({
      success: true,
      data: "Please\thelp with my case.",
    });
  });

  it("trims subjects and treats whitespace-only cover letters as absent", () => {
    expect(subjectField.safeParse("  legal-advice ")).toEqual({
      success: true,
      data: "legal-advice",
    });
    expect(subjectField.safeParse("  ").success).toBe(false);
    expect(coverLetterField.safeParse("   ")).toEqual({ success: true, data: undefined });
    expect(coverLetterField.safeParse("  My cover letter  ")).toEqual({
      success: true,
      data: "My cover letter",
    });
  });
});

describe("recaptchaField", () => {
  it("requires a token", () => {
    expect(messages(recaptchaField.safeParse(""))).toEqual(["recaptcha_required"]);
    expect(messages(recaptchaField.safeParse("   "))).toEqual(["recaptcha_required"]);
    expect(messages(recaptchaField.safeParse("\u200b "))).toEqual(["recaptcha_required"]);
    expect(recaptchaField.safeParse("token").success).toBe(true);
    expect(recaptchaField.safeParse("  token  ")).toEqual({ success: true, data: "token" });
  });
});
