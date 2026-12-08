import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { isbot } from "isbot";
import type { RenderToPipeableStreamOptions } from "react-dom/server";
import { renderToPipeableStream } from "react-dom/server";
import type { EntryContext, RouterContextProvider } from "react-router";
import { ServerRouter } from "react-router";
import { createCspNonce } from "./csp.server";

export const streamTimeout = 5_000;

/**
 * Adapted from the React Router default entry server, with CSP nonce plumbing:
 * the root loader generates the per-request nonce and route `headers()`
 * forwards it here as the internal `x-csp-nonce` header (deleted before the
 * response is sent). The nonce is passed to both <ServerRouter> (framework
 * context for <Scripts>/<ScrollRestoration>/<Links>) and
 * renderToPipeableStream (React's own streaming inline scripts).
 */
export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext: RouterContextProvider,
) {
  // https://httpwg.org/specs/rfc9110.html#HEAD
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    });
  }

  const nonce = responseHeaders.get("x-csp-nonce") ?? createCspNonce();
  responseHeaders.delete("x-csp-nonce");

  return new Promise((resolve, reject) => {
    let shellRendered = false;
    let settled = false;
    const userAgent = request.headers.get("user-agent");

    const readyOption: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode ? "onAllReady" : "onShellReady";

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const clearTimer = () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
        timeoutId = undefined;
      }
    };

    timeoutId = setTimeout(() => {
      clearTimer();
      abort();
      // Before the shell is sent the request must fail instead of hanging;
      // afterwards aborting simply truncates the hung tail of the stream.
      if (!settled) {
        settled = true;
        reject(new Error("SSR stream timed out"));
      }
    }, streamTimeout + 1000);

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} nonce={nonce} />,
      {
        nonce,
        [readyOption]() {
          shellRendered = true;
          settled = true;
          const body = new PassThrough({
            final(callback) {
              clearTimer();
              callback();
            },
          });
          const stream = createReadableStreamFromReadable(body);

          responseHeaders.set("Content-Type", "text/html");

          pipe(body);

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            }),
          );
        },
        onShellError(error: unknown) {
          if (!settled) {
            settled = true;
            clearTimer();
            reject(error);
          }
        },
        onError(error: unknown) {
          responseStatusCode = 500;
          if (shellRendered) {
            console.error(error);
          }
        },
      },
    );
  });
}
