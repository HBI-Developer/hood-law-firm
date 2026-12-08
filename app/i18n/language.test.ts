import type { i18n as I18nInstance } from "i18next";
import { describe, expect, it, vi } from "vitest";
import { changeLanguageSequenced } from "./language";

function fakeI18n(initial: Locale) {
  let language = initial;
  const pending: Array<{ lang: Locale; settle: () => void }> = [];

  const instance = {
    get language() {
      return language;
    },
    changeLanguage: vi.fn(
      (lang: Locale) =>
        new Promise<void>((resolve) => {
          pending.push({
            lang,
            settle: () => {
              language = lang;
              resolve();
            },
          });
        }),
    ),
  };

  return {
    instance: instance as unknown as I18nInstance,
    changeLanguage: instance.changeLanguage,
    pending,
  };
}

describe("changeLanguageSequenced", () => {
  it("applies the newest request when an older one resolves later", async () => {
    const { instance, changeLanguage, pending } = fakeI18n("en");

    const older = changeLanguageSequenced(instance, "ar");
    const newer = changeLanguageSequenced(instance, "en");

    expect(pending).toHaveLength(1);
    pending[0].settle();

    // The older call now re-applies the newest request.
    await vi.waitFor(() => expect(pending).toHaveLength(2));
    pending[1].settle();

    await Promise.all([older, newer]);

    expect(changeLanguage).toHaveBeenCalledTimes(2);
    expect(changeLanguage).toHaveBeenLastCalledWith("en");
    expect(instance.language).toBe("en");
  });

  it("does not re-apply when the newest request already landed", async () => {
    const { instance, changeLanguage, pending } = fakeI18n("en");

    const older = changeLanguageSequenced(instance, "ar");
    const newer = changeLanguageSequenced(instance, "ar");

    expect(pending).toHaveLength(2);
    // The newer call lands first; when the older one settles afterwards the
    // language already matches the newest request, so nothing re-applies.
    pending[1]?.settle();
    pending[0]?.settle();

    await Promise.all([older, newer]);

    expect(changeLanguage).toHaveBeenCalledTimes(2);
    expect(instance.language).toBe("ar");
  });

  it("applies a single change exactly once", async () => {
    const { instance, changeLanguage, pending } = fakeI18n("en");

    const change = changeLanguageSequenced(instance, "ar");
    expect(pending).toHaveLength(1);
    pending[0]?.settle();
    await change;

    expect(changeLanguage).toHaveBeenCalledTimes(1);
    expect(changeLanguage).toHaveBeenCalledWith("ar");
    expect(instance.language).toBe("ar");
  });

  it("does not re-apply when the current request resolves without switching", async () => {
    const changeLanguage = vi.fn(async () => {});
    const instance = {
      language: "en",
      changeLanguage,
    } as unknown as I18nInstance;

    await changeLanguageSequenced(instance, "ar");

    // The request is still the latest one, so no second application happens
    // even though the language never actually changed.
    expect(changeLanguage).toHaveBeenCalledTimes(1);
    expect(changeLanguage).toHaveBeenCalledWith("ar");
  });

  it("does nothing when the requested language is already active", async () => {
    const { instance, changeLanguage, pending } = fakeI18n("en");

    await changeLanguageSequenced(instance, "en");

    expect(changeLanguage).not.toHaveBeenCalled();
    expect(pending).toHaveLength(0);
  });
});
