import type { TFunction } from "i18next";
import { describe, expect, it, vi } from "vitest";
import { createMeta, pageMetaTags } from "./meta";

describe("pageMetaTags", () => {
  it("translates the title with the title interpolation value", () => {
    const t = vi.fn((_key: string, _options: { title: string }) => "Translated title");

    expect(pageMetaTags(t as unknown as TFunction, "About", "About us")).toEqual({
      title: "Translated title",
      description: "About us",
    });
    expect(t).toHaveBeenCalledWith("title", { title: "About" });
  });
});

describe("createMeta", () => {
  it("falls back to a generic title without loader data", () => {
    expect(createMeta({})).toEqual([{ title: "Law Firm" }]);
    expect(createMeta({ loaderData: undefined })).toEqual([{ title: "Law Firm" }]);
  });

  it("emits title and description descriptors from loader data", () => {
    expect(
      createMeta({
        loaderData: { metaTags: { title: "Services", description: "Our practice areas" } },
      }),
    ).toEqual([{ title: "Services" }, { name: "description", content: "Our practice areas" }]);
  });
});
