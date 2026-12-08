import { describe, expect, it } from "vitest";
import { strictPhoneField } from "./validation.server";

function messages(result: { success: boolean; error?: { issues: Array<{ message: string }> } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe("strictPhoneField (server)", () => {
  it("accepts libphonenumber-valid numbers", () => {
    expect(strictPhoneField.safeParse("+14155552671").success).toBe(true);
    expect(strictPhoneField.safeParse("+249110130094").success).toBe(true);
  });

  it("rejects well-formed but invalid numbers the client regex would pass", () => {
    expect(strictPhoneField.safeParse("+9991234567").success).toBe(false);
    expect(messages(strictPhoneField.safeParse("+9991234567"))).toEqual(["invalid_phone"]);
  });

  it("keeps the required/invalid codes", () => {
    expect(messages(strictPhoneField.safeParse(undefined))).toContain("field_required");
    expect(messages(strictPhoneField.safeParse(""))).toContain("field_required");
    expect(messages(strictPhoneField.safeParse("not-a-phone"))).toEqual(["invalid_phone"]);
  });

  it("rejects whitespace, short, overlong and unformatted numbers", () => {
    expect(messages(strictPhoneField.safeParse(" "))).toEqual(["invalid_phone"]);
    expect(messages(strictPhoneField.safeParse("+1"))).toEqual(["invalid_phone"]);
    expect(strictPhoneField.safeParse("14155552671").success).toBe(false);
    expect(strictPhoneField.safeParse("0044155552671").success).toBe(false);
    expect(strictPhoneField.safeParse("+141555526710000000000000").success).toBe(false);
    expect(strictPhoneField.safeParse(" +14155552671").success).toBe(false);
  });

  it("rejects non-string inputs", () => {
    expect(strictPhoneField.safeParse(null).success).toBe(false);
    expect(strictPhoneField.safeParse(14155552671).success).toBe(false);
  });

  it("accepts other valid international numbers", () => {
    expect(strictPhoneField.safeParse("+442071234567").success).toBe(true);
  });
});
