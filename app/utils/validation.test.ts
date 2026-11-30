import { describe, expect, it } from "vitest";
import { emailField, nameField, phoneField, recaptchaField } from "./validation";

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
});

describe("recaptchaField", () => {
  it("requires a token", () => {
    expect(messages(recaptchaField.safeParse(""))).toEqual(["recaptcha_required"]);
    expect(recaptchaField.safeParse("token").success).toBe(true);
  });
});
