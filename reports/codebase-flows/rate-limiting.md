# Rate Limiting (in-memory)

> Flow id: `rate-limiting` · Diagram: [`graphs/rate-limiting.png`](graphs/rate-limiting.png) · Mermaid source: [`graphs/rate-limiting.mmd`](graphs/rate-limiting.mmd)

## Entry point

- app/services/rateLimit.server.ts — submissionRateLimiter singleton; consumed by both form actions and article loader

## Associated files

- `app/services/rateLimit.server.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `RateLimiter` | `app/services/rateLimit.server.ts` |
| `submissionRateLimiter` | `app/services/rateLimit.server.ts` |
| `getClientIp` | `app/services/rateLimit.server.ts` |
| `RateLimiter.consume` | `app/services/rateLimit.server.ts` |
| `RateLimiter.reset` | `app/services/rateLimit.server.ts` |
| `RateLimiter.prune (private)` | `app/services/rateLimit.server.ts` |

## Execution flow diagram

```text
ENTRY: app/services/rateLimit.server.ts — submissionRateLimiter singleton; consumed by both form actions and article loader
+-- consume(key, limit, windowMs, now): prune() first (only when >10k tracked keys, drops windows whose timestamps all expired)
+-- Per-key window: filter timestamps > now-windowMs; if count >= limit -> {allowed:false, retryAfterSeconds = ceil((oldest+windowMs-now)/1000), min 1}
+-- Otherwise push now -> {allowed:true, retryAfterSeconds:0}
+-- Keys: 'contact:<ip>', 'careers:<ip>' (10/min each), 'article-view:<ip>' (30/min)
+-- getClientIp: x-forwarded-for first hop, else cf-connecting-ip, else x-real-ip, else 'unknown'
`- Actions translate denial via rateLimitedResponse (429 + Retry-After header); article loader silently skips the increment
`-- END

Error / edge branches:
  * All requests behind one proxy without x-forwarded-for -> shared 'unknown' bucket (over-blocking)
  * Process restart -> all windows reset (in-memory state)
```

## Execution summary

1. consume(key, limit, windowMs, now): prune() first (only when >10k tracked keys, drops windows whose timestamps all expired)
2. Per-key window: filter timestamps > now-windowMs; if count >= limit -> {allowed:false, retryAfterSeconds = ceil((oldest+windowMs-now)/1000), min 1}
3. Otherwise push now -> {allowed:true, retryAfterSeconds:0}
4. Keys: 'contact:<ip>', 'careers:<ip>' (10/min each), 'article-view:<ip>' (30/min)
5. getClientIp: x-forwarded-for first hop, else cf-connecting-ip, else x-real-ip, else 'unknown'
6. Actions translate denial via rateLimitedResponse (429 + Retry-After header); article loader silently skips the increment

Error / edge branches:

- All requests behind one proxy without x-forwarded-for -> shared 'unknown' bucket (over-blocking)
- Process restart -> all windows reset (in-memory state)

## Mermaid chart

```mermaid
flowchart TD
    S0["consume(key, limit, windowMs, now): prune() first (only when >10k tracke..."]
    S1["Per-key window: filter timestamps > now-windowMs; if count >= limit -> {..."]
    S2["Otherwise push now -> {allowed:true, retryAfterSeconds:0}"]
    S3["Keys: 'contact:<ip>', 'careers:<ip>' (10/min each), 'article-view:<ip>' ..."]
    S4["getClientIp: x-forwarded-for first hop, else cf-connecting-ip, else x-re..."]
    S5["Actions translate denial via rateLimitedResponse (429 + Retry-After head..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> END(["done"])
    S5 -. edge .-> B0["All requests behind one proxy without x-forwarded-for -> shared 'unknown..."]
    S5 -. edge .-> B1["Process restart -> all windows reset (in-memory state)"]
```

Rendered image: [`graphs/rate-limiting.png`](graphs/rate-limiting.png) (regenerate with `mmdc -i graphs/rate-limiting.mmd -o graphs/rate-limiting.png`).

## Extraneous elements, observations & potentially missing steps

- State is per-process: multi-instance/serverless deployments multiply the effective limit (documented tradeoff; single-instance assumption). Netlify functions would each have their own limiter.
- No reset of expired empty windows until prune threshold — map can hold up to 10k stale keys.
- getClientIp trusts x-forwarded-for unconditionally — spoofable if the app is reachable directly, bypassing platform proxy.

## Tooling evidence

code2flow graph: submissionRateLimiter.consume() from sendEmail/sendApplication/article loader.
