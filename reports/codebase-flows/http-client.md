# HTTP Client with Timeout & Retry

> Flow id: `http-client` · Diagram: [`graphs/http-client.png`](graphs/http-client.png) · Mermaid source: [`graphs/http-client.mmd`](graphs/http-client.mmd)

## Entry point

- fetchWithTimeout (reCAPTCHA siteverify)
- withTimeout (Brevo SDK call in sendEmailDetailed)

## Associated files

- `app/services/http.server.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `fetchWithTimeout` | `app/services/http.server.ts` |
| `withTimeout` | `app/services/http.server.ts` |

## Execution flow diagram

```text
ENTRY: fetchWithTimeout (reCAPTCHA siteverify)
  also: withTimeout (Brevo SDK call in sendEmailDetailed)
+-- fetchWithTimeout(url, {timeoutMs=5000, retries=0, retryDelayMs=250}): per-attempt AbortController timer
+-- Caller abort signal is forwarded into the attempt controller (and listener removed in finally)
+-- Retry only transient failures: network throw, HTTP 429, HTTP >=500; backoff delay = retryDelayMs * 2^attempt
+-- Caller-aborted attempts are never retried (AbortError + signal.aborted -> rethrow)
`- withTimeout(promise, ms, label): Promise.race against a rejecting timer; underlying promise may still complete in background (SDK cannot be aborted)
`-- END

Error / edge branches:
  * Retries exhausted -> last response returned (5xx) or error rethrown (network)
  * Timeout -> AbortError propagates; timer cleared in finally either way
```

## Execution summary

1. fetchWithTimeout(url, {timeoutMs=5000, retries=0, retryDelayMs=250}): per-attempt AbortController timer
2. Caller abort signal is forwarded into the attempt controller (and listener removed in finally)
3. Retry only transient failures: network throw, HTTP 429, HTTP >=500; backoff delay = retryDelayMs * 2^attempt
4. Caller-aborted attempts are never retried (AbortError + signal.aborted -> rethrow)
5. withTimeout(promise, ms, label): Promise.race against a rejecting timer; underlying promise may still complete in background (SDK cannot be aborted)

Error / edge branches:

- Retries exhausted -> last response returned (5xx) or error rethrown (network)
- Timeout -> AbortError propagates; timer cleared in finally either way

## Mermaid chart

```mermaid
flowchart TD
    S0["fetchWithTimeout(url, {timeoutMs=5000, retries=0, retryDelayMs=250}): pe..."]
    S1["Caller abort signal is forwarded into the attempt controller (and listen..."]
    S2["Retry only transient failures: network throw, HTTP 429, HTTP >=500; back..."]
    S3["Caller-aborted attempts are never retried (AbortError + signal.aborted -..."]
    S4["withTimeout(promise, ms, label): Promise.race against a rejecting timer;..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["Retries exhausted -> last response returned (5xx) or error rethrown (net..."]
    S4 -. edge .-> B1["Timeout -> AbortError propagates; timer cleared in finally either way"]
```

Rendered image: [`graphs/http-client.png`](graphs/http-client.png) (regenerate with `mmdc -i graphs/http-client.mmd -o graphs/http-client.png`).

## Extraneous elements, observations & potentially missing steps

- Default retries=0: only reCAPTCHA verification opts into retries:2 (side-effect-free POST). Email send deliberately does not retry at HTTP layer (duplicate-send risk) — only bounded by withTimeout.
- withTimeout leaves the Brevo promise running after timeout: a late success is ignored, a late rejection is handled by the race (no unhandled rejection because race subscribes).
- runAttempt strips timeoutMs/retries/retryDelayMs from the fetch init (destructured rest) so they never leak to fetch().

## Tooling evidence

code2flow: fetchWithTimeout -> runAttempt; verifyRecaptchaDetailed is the only retries:2 caller.
