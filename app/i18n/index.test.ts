import { describe, expect, it } from "vitest";
import { createI18nInstance } from "./index";

describe("createI18nInstance", () => {
  it("defaults to English and interpolates without escaping", () => {
    const instance = createI18nInstance();

    expect(instance.language).toBe("en");
    expect(instance.t("title", { title: "Blog" })).toBe("Hood bin Adel law firm | Blog");
    expect(instance.t("title", { title: "<b>Blog</b>" })).toBe(
      "Hood bin Adel law firm | <b>Blog</b>",
    );
  });

  it("creates an Arabic instance on request", () => {
    const instance = createI18nInstance("ar");

    expect(instance.language).toBe("ar");
    expect(instance.t("title", { title: "المدونة" })).toBe("مكتب هود بن عادل للمحاماة | المدونة");
  });

  it("keeps empty translations empty instead of falling back to the key", () => {
    const instance = createI18nInstance("en");

    expect(instance.options.returnEmptyString).toBe(true);
  });

  it("returns independent instances per call", () => {
    const first = createI18nInstance("en"),
      second = createI18nInstance("ar");

    expect(first).not.toBe(second);
    expect(first.language).toBe("en");
    expect(second.language).toBe("ar");
  });

  it("falls back to the default language for missing keys", () => {
    const instance = createI18nInstance("ar");

    expect(instance.t("no.such.key.exists")).toBe("no.such.key.exists");
  });
});
