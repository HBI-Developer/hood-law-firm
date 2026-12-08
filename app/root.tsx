/* biome-ignore-all lint/security/noDangerouslySetInnerHtml: CSS_REVEAL_SCRIPT is a constant internal string (critical-css.ts), nonce-covered */
import { Icon } from "@iconify/react";
import { useMemo, useState } from "react";
import { Button } from "react-aria-components";
import { I18nextProvider, useTranslation } from "react-i18next";
import { Provider as ReduxProvider } from "react-redux";
import {
  data,
  isRouteErrorResponse,
  Link,
  Links,
  type LoaderFunctionArgs,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";
import "react-phone-number-input/style.css";
import type { Route } from "./+types/root";
import "./app.css";
import "./icons";
import { LanguageManager } from "./components";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./constants";
import { localeCookie } from "./cookies.server";
import { CRITICAL_CSS, CSS_REVEAL_SCRIPT } from "./critical-css";
import { buildContentSecurityPolicy, CSP_STYLE_HASH, createCspNonce } from "./csp.server";
import { createI18nInstance } from "./i18n";
import { getLang } from "./i18n/server";
import NotFound from "./routes/not-found";
import { makeStore } from "./store";

// All fonts used by the app are self-hosted in /public/fonts (see app.css).
// The previous Inter stylesheet was unused and render-blocking. Preloading the
// two primary faces reduces font-swap layout shifts.
// Preload the primary faces so font swaps happen as early as possible
// (ideally before the critical-CSS visibility gate lifts). The gate in
// critical-css.ts absorbs the Slow-3G CSS-contention cost these preloads
// would otherwise cause.
export const links: Route.LinksFunction = () => [
  {
    rel: "preload",
    as: "font",
    type: "font/woff2",
    href: "/fonts/Lora-Regular.woff2",
    crossOrigin: "anonymous",
  },
  {
    rel: "preload",
    as: "font",
    type: "font/woff2",
    href: "/fonts/Lora-Bold.woff2",
    crossOrigin: "anonymous",
  },
  {
    rel: "preload",
    as: "font",
    type: "font/woff2",
    href: "/fonts/sakkal-majalla.woff2",
    crossOrigin: "anonymous",
  },
  {
    rel: "preload",
    as: "font",
    type: "font/woff2",
    href: "/fonts/sakkal-majalla-bold.woff2",
    crossOrigin: "anonymous",
  },
];

// Local parity for the Netlify headers below; static assets are covered by
// netlify.toml in production. Loader headers (e.g. Set-Cookie) still win.
const STATIC_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export const headers: Route.HeadersFunction = ({ loaderHeaders }) => {
  const nonce = loaderHeaders.get("x-csp-nonce"),
    policy = buildContentSecurityPolicy(nonce, loaderHeaders.get("x-csp-style-hash"));
  return {
    ...STATIC_SECURITY_HEADERS,
    "Content-Security-Policy": policy,
    // Internal: read (and deleted) by entry.server.tsx for SSR nonce plumbing.
    ...(nonce ? { "x-csp-nonce": nonce } : {}),
  };
};

export const loader = async ({ request, url }: LoaderFunctionArgs) => {
  const cookieHeader = request.headers.get("Cookie"),
    locale = await getLang(request, url),
    currentCookieValue = await localeCookie.parse(cookieHeader),
    nonce = createCspNonce(),
    cspHeaders = { "x-csp-nonce": nonce, "x-csp-style-hash": CSP_STYLE_HASH };

  if (currentCookieValue !== locale) {
    return data(
      { locale, nonce },
      {
        headers: {
          ...cspHeaders,
          "Set-Cookie": await localeCookie.serialize(locale),
        },
      },
    );
  }

  return data({ locale, nonce }, { headers: cspHeaders });
};

export function Layout({ children }: { children: React.ReactNode }) {
  const rootData = useRouteLoaderData("root") as { locale?: Locale; nonce?: string } | undefined,
    locale = rootData?.locale ?? DEFAULT_LANGUAGE,
    instance = useMemo(() => createI18nInstance(locale), [locale]),
    [reduxStore] = useState(makeStore);

  return (
    <ReduxProvider store={reduxStore}>
      <I18nextProvider i18n={instance}>
        <LanguageManager>
          <html lang={locale} dir={SUPPORTED_LANGUAGES[locale].direction}>
            <head>
              <meta charSet="utf-8" />
              <meta name="viewport" content="width=device-width, initial-scale=1" />
              <link rel="icon" href="/icon.svg" type="image/svg+xml"></link>
              <Meta />
              <Links />
              <style id="critical-css">{CRITICAL_CSS}</style>
              {/* Paint gate is a production-build optimization; in dev it
                  interferes with React Router's critical-CSS lifecycle. */}
              {import.meta.env.PROD && (
                <script
                  nonce={rootData?.nonce}
                  dangerouslySetInnerHTML={{ __html: CSS_REVEAL_SCRIPT }}
                />
              )}
            </head>
            <body>
              {children}

              <ScrollRestoration nonce={rootData?.nonce} />
              <Scripts nonce={rootData?.nonce} />
            </body>
          </html>
        </LanguageManager>
      </I18nextProvider>
    </ReduxProvider>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t, i18n } = useTranslation();
  let statusCode = 500,
    details = "An unexpected error occurred.",
    stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    statusCode = error.status;
    if (statusCode === 404) {
      return <NotFound />;
    }
    details = error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <div className="h-screen flex flex-col bg-primary items-center justify-center text-center px-4">
      <div className="relative mb-8">
        <Icon
          icon="solar:danger-triangle-bold-duotone"
          width="120"
          className="text-red-500/10 absolute -top-10 -left-10 rotate-12"
        />
        <h1 className="text-6xl font-primary font-bold text-secondary tracking-tighter relative z-10">
          {statusCode}
        </h1>
      </div>

      <h2 className="text-3xl font-secondary font-bold text-side-1 mb-4">
        {t("errors.error_general.heading")}
      </h2>

      <p className="max-w-md text-secondary/70 font-secondary text-lg mb-4">
        {t("errors.error_general.describe")}
      </p>

      <p className="max-w-md text-red-500/80 font-secondary text-sm mb-10 bg-red-50 px-4 py-2 rounded-lg border border-red-100">
        {details}
      </p>

      <Link to="/" className="outline-none">
        <Button className="flex items-center gap-2 bg-side-1 text-primary px-8 py-3 rounded-md font-secondary text-lg hover:bg-side-3 transition-colors shadow-lg group outline-none focus:ring-2 focus:ring-side-2">
          <Icon
            icon={i18n.language === "ar" ? "lucide:arrow-right" : "lucide:arrow-left"}
            className="group-hover:-translate-x-1 transition-transform rtl:rotate-0 ltr:rotate-180"
          />
          {t("404.back_home")}
        </Button>
      </Link>

      {stack && import.meta.env.DEV && (
        <pre className="mt-8 max-w-4xl p-6 bg-stone-900 text-stone-300 rounded-2xl overflow-auto text-left text-xs font-mono shadow-2xl border border-stone-800">
          <code className="block">{stack}</code>
        </pre>
      )}
    </div>
  );
}
