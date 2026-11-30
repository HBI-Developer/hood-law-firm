import { createCookie } from "react-router";

/** Locale preference shared by the root loader and server-side translators. */
export const localeCookie = createCookie("language", {
  path: "/",
  sameSite: "lax",
  httpOnly: false,
  maxAge: 31536000,
});
