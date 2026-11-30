import { describe, expect, it } from "vitest";
import languageReducer, { setLanguage } from "./language";

describe("language slice", () => {
  it("starts with the default locale", () => {
    expect(languageReducer(undefined, { type: "unknown" })).toEqual({ locale: "en" });
  });

  it("replaces the locale from the action payload", () => {
    const action = setLanguage("ar");

    expect(action).toEqual({ type: "language/setLanguage", payload: "ar" });
    expect(languageReducer({ locale: "en" }, action)).toEqual({ locale: "ar" });
    expect(languageReducer({ locale: "ar" }, setLanguage("en"))).toEqual({ locale: "en" });
  });
});
