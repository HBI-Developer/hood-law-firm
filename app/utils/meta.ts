import type { TFunction } from "i18next";
import type { MetaDescriptor } from "react-router";

export interface PageMetaTags {
  title: string;
  description: string;
}

/** Shared title/description shape used by every route loader. */
export function pageMetaTags(t: TFunction, title: string, description: string): PageMetaTags {
  return {
    title: t("title", { title }) as string,
    description: description as string,
  };
}

/** Shared `meta` export for routes whose loader returns `metaTags`. */
export function createMeta({
  loaderData,
}: {
  loaderData?: { metaTags: PageMetaTags };
}): MetaDescriptor[] {
  if (!loaderData) return [{ title: "Law Firm" }];

  const { title, description } = loaderData.metaTags;
  return [{ title }, { name: "description", content: description }];
}
