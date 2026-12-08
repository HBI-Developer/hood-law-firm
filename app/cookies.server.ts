import { createCookie } from "react-router";

const isProduction = process.env.NODE_ENV === "production",
  viewedCookieSecret = process.env.VIEWED_COOKIE_SECRET;

if (isProduction && !viewedCookieSecret) {
  console.error("Critical: VIEWED_COOKIE_SECRET is missing; article view tracking is disabled.");
}

/** Locale preference shared by the root loader and server-side translators. */
export const localeCookie = createCookie("language", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: isProduction,
  maxAge: 31536000,
});

/**
 * Slugs the visitor has already viewed, used to count each article once.
 * Signed so the list cannot be forged; in production a missing secret
 * disables tracking entirely instead of falling back to an unsigned cookie.
 */
export const viewedArticlesCookie = createCookie("viewed_articles", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: isProduction,
  maxAge: 60 * 60 * 24,
  secrets: viewedCookieSecret
    ? [viewedCookieSecret]
    : isProduction
      ? []
      : ["hood-law-dev-viewed-articles"],
});

export const viewedArticlesTrackingEnabled = viewedArticlesCookie.isSigned;

/** Pre-signing cookie format, accepted once and re-serialized signed. */
export const legacyViewedArticlesCookie = createCookie("viewed_articles", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: isProduction,
  maxAge: 60 * 60 * 24,
});
