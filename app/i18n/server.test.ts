import { describe, expect, it } from "vitest";
import { localeCookie } from "~/cookies.server";
import { getFixedT, getLang } from "./server";

async function fakeRequest(cookieLocale?: Locale, acceptLanguage?: string) {
  const headers = new Headers();
  if (cookieLocale) {
    const serialized = await localeCookie.serialize(cookieLocale);
    headers.set("cookie", serialized.split(";")[0] ?? "");
  }
  if (acceptLanguage) headers.set("accept-language", acceptLanguage);

  return { headers } as Request;
}

describe("getLang", () => {
  it("prefers a supported path segment over query and cookie", async () => {
    const request = await fakeRequest("ar");

    expect(await getLang(request, new URL("https://example.com/en/blog?lng=ar"))).toBe("en");
  });

  it("falls back to the lng query parameter when the path is unsupported", async () => {
    const request = await fakeRequest("en");

    expect(await getLang(request, new URL("https://example.com/fr/blog?lng=ar"))).toBe("ar");
  });

  it("falls back to the cookie when path and query are unsupported", async () => {
    const request = await fakeRequest("en");

    expect(await getLang(request, new URL("https://example.com/fr/blog"))).toBe("en");
  });

  it("falls back to Accept-Language, then the default locale", async () => {
    const arabic = await fakeRequest(undefined, "ar-EG,ar;q=0.9,en;q=0.8");
    expect(await getLang(arabic, new URL("https://example.com/"))).toBe("ar");

    const none = await fakeRequest();
    expect(await getLang(none, new URL("https://example.com/"))).toBe("en");
  });

  it("derives the locale from the request URL when no URL is passed", async () => {
    const request = {
      headers: new Headers(),
      url: "https://example.com/ar/blog",
    } as Request;

    expect(await getLang(request)).toBe("ar");
  });
});

function requestWithUrl(url: string) {
  return { headers: new Headers(), url } as Request;
}

describe("getFixedT", () => {
  it("returns an English translator for English paths", async () => {
    const t = await getFixedT(requestWithUrl("https://example.com/en/blog"));

    expect(typeof t).toBe("function");
    expect(t("title", { title: "Blog" })).toBe("Hood bin Adel law firm | Blog");
  });

  it("returns an Arabic translator for Arabic paths", async () => {
    const t = await getFixedT(requestWithUrl("https://example.com/ar/blog"));

    expect(t("title", { title: "المدونة" })).toContain("المدونة");
    expect(t("title", { title: "المدونة" })).not.toContain("Blog");
  });

  it("caches one translator per locale across requests", async () => {
    const first = await getFixedT(requestWithUrl("https://example.com/en/about")),
      second = await getFixedT(
        requestWithUrl("https://example.com/en/contact"),
        new URL("https://example.com/en/careers"),
      );

    expect(second).toBe(first);
  });

  it("falls back to the default locale translator for unsupported paths", async () => {
    const t = await getFixedT(requestWithUrl("https://example.com/fr/blog"));

    expect(t("title", { title: "Blog" })).toBe("Hood bin Adel law firm | Blog");
  });
});
