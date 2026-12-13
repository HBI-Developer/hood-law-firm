# CSP & Security Headers

> Flow id: `csp-security-headers` · Diagram: [`graphs/csp-security-headers.png`](graphs/csp-security-headers.png) · Mermaid source: [`graphs/csp-security-headers.mmd`](graphs/csp-security-headers.mmd)

## Entry point

- app/root.tsx headers() (loaderHeaders carry x-csp-nonce / x-csp-style-hash)
- app/entry.server.tsx (deletes internal nonce header)

## Associated files

- `app/csp.server.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `CSP_STYLE_HASH` | `app/csp.server.ts` |
| `createCspNonce` | `app/csp.server.ts` |
| `buildContentSecurityPolicy` | `app/csp.server.ts` |

## Execution flow diagram

```text
ENTRY: app/root.tsx headers() (loaderHeaders carry x-csp-nonce / x-csp-style-hash)
  also: app/entry.server.tsx (deletes internal nonce header)
+-- Root loader creates nonce (randomBytes 16, base64) and attaches x-csp-nonce + x-csp-style-hash to loader data headers
+-- headers() reads them back via loaderHeaders and builds the policy with buildContentSecurityPolicy
+-- Production: script-src 'self' + nonce + 'strict-dynamic' + google recaptcha hosts; style-src-elem restricted to 'self' + sha256(CRITICAL_CSS) + 3 library style hashes
+-- No nonce (error-boundary path): falls back to 'unsafe-inline' WITHOUT 'strict-dynamic' (which would make CSP3 browsers ignore unsafe-inline)
+-- Static headers merge: X-Content-Type-Options nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy (camera/mic/location off)
+-- entry.server retrieves x-csp-nonce, deletes it from response headers before sending, passes it to ServerRouter (<Scripts>/<ScrollRestoration>) and renderToPipeableStream
`- Dev builds use DEV_POLICY (unsafe-inline/unsafe-eval) because Vite injects inline assets in dev
`-- END

Error / edge branches:
  * Missing style hash -> style-src-elem falls back to 'unsafe-inline'
  * Library upgrade changes injected <style> content -> its sha256 hash must be updated or CSP blocks it (surfaced by security probe tests)
```

## Execution summary

1. Root loader creates nonce (randomBytes 16, base64) and attaches x-csp-nonce + x-csp-style-hash to loader data headers
2. headers() reads them back via loaderHeaders and builds the policy with buildContentSecurityPolicy
3. Production: script-src 'self' + nonce + 'strict-dynamic' + google recaptcha hosts; style-src-elem restricted to 'self' + sha256(CRITICAL_CSS) + 3 library style hashes
4. No nonce (error-boundary path): falls back to 'unsafe-inline' WITHOUT 'strict-dynamic' (which would make CSP3 browsers ignore unsafe-inline)
5. Static headers merge: X-Content-Type-Options nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy (camera/mic/location off)
6. entry.server retrieves x-csp-nonce, deletes it from response headers before sending, passes it to ServerRouter (<Scripts>/<ScrollRestoration>) and renderToPipeableStream
7. Dev builds use DEV_POLICY (unsafe-inline/unsafe-eval) because Vite injects inline assets in dev

Error / edge branches:

- Missing style hash -> style-src-elem falls back to 'unsafe-inline'
- Library upgrade changes injected <style> content -> its sha256 hash must be updated or CSP blocks it (surfaced by security probe tests)

## Mermaid chart

```mermaid
flowchart TD
    S0["Root loader creates nonce (randomBytes 16, base64) and attaches x-csp-no..."]
    S1["headers() reads them back via loaderHeaders and builds the policy with b..."]
    S2["Production: script-src 'self' + nonce + 'strict-dynamic' + google recapt..."]
    S3["No nonce (error-boundary path): falls back to 'unsafe-inline' WITHOUT 's..."]
    S4["Static headers merge: X-Content-Type-Options nosniff, X-Frame-Options DE..."]
    S5["entry.server retrieves x-csp-nonce, deletes it from response headers bef..."]
    S6["Dev builds use DEV_POLICY (unsafe-inline/unsafe-eval) because Vite injec..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Missing style hash -> style-src-elem falls back to 'unsafe-inline'"]
    S6 -. edge .-> B1["Library upgrade changes injected <style> content -> its sha256 hash must..."]
```

Rendered image: [`graphs/csp-security-headers.png`](graphs/csp-security-headers.png) (regenerate with `mmdc -i graphs/csp-security-headers.mmd -o graphs/csp-security-headers.png`).

## Extraneous elements, observations & potentially missing steps

- CSP_STYLE_HASH is computed at module load from CRITICAL_CSS — hashing and CSS must stay in sync by construction (they do: csp.server imports critical-css).
- Netlify deployment duplicates these headers in netlify.toml for static assets; root headers() is the local/SSR parity layer (comment in root.tsx).
- Inline style attributes keep 'unsafe-inline' by design (dynamic widths/colors); style elements are locked down.

## Tooling evidence

code2flow: buildContentSecurityPolicy, createCspNonce nodes; 0x profile hot path includes createHash at startup only.
