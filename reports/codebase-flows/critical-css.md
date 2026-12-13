# Critical CSS Paint Gate

> Flow id: `critical-css` · Diagram: [`graphs/critical-css.png`](graphs/critical-css.png) · Mermaid source: [`graphs/critical-css.mmd`](graphs/critical-css.mmd)

## Entry point

- app/root.tsx Layout <style id=critical-css> + nonce'd CSS_REVEAL_SCRIPT (production only)

## Associated files

- `app/critical-css.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `CRITICAL_CSS` | `app/critical-css.ts` |
| `CSS_REVEAL_SCRIPT` | `app/critical-css.ts` |

## Execution flow diagram

```text
ENTRY: app/root.tsx Layout <style id=critical-css> + nonce'd CSS_REVEAL_SCRIPT (production only)
+-- CRITICAL_CSS string (layered preflight-equivalent resets + overlay geometry + :root font) is inlined in <head>
+-- CSP allows it via sha256 hash (see csp-security-headers; computed in csp.server.ts from this exact string)
+-- In production, CSS_REVEAL_SCRIPT runs after stylesheet links: adds html.js-css-pending (visibility:hidden)
+-- Script counts linked stylesheets; each load/error decrements; at zero (or after 3s failsafe) the class is removed and first paint happens once, fully styled
`- No stylesheet links (dev injection) -> reveals immediately; no-JS clients never get the class and paint normally
`-- END

Error / edge branches:
  * Slow CSS -> 3s failsafe reveals anyway (unstyled flash instead of blank page)
  * CSS error event -> treated as done for that link
```

## Execution summary

1. CRITICAL_CSS string (layered preflight-equivalent resets + overlay geometry + :root font) is inlined in <head>
2. CSP allows it via sha256 hash (see csp-security-headers; computed in csp.server.ts from this exact string)
3. In production, CSS_REVEAL_SCRIPT runs after stylesheet links: adds html.js-css-pending (visibility:hidden)
4. Script counts linked stylesheets; each load/error decrements; at zero (or after 3s failsafe) the class is removed and first paint happens once, fully styled
5. No stylesheet links (dev injection) -> reveals immediately; no-JS clients never get the class and paint normally

Error / edge branches:

- Slow CSS -> 3s failsafe reveals anyway (unstyled flash instead of blank page)
- CSS error event -> treated as done for that link

## Mermaid chart

```mermaid
flowchart TD
    S0["CRITICAL_CSS string (layered preflight-equivalent resets + overlay geome..."]
    S1["CSP allows it via sha256 hash (see csp-security-headers; computed in csp..."]
    S2["In production, CSS_REVEAL_SCRIPT runs after stylesheet links: adds html...."]
    S3["Script counts linked stylesheets; each load/error decrements; at zero (o..."]
    S4["No stylesheet links (dev injection) -> reveals immediately; no-JS client..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["Slow CSS -> 3s failsafe reveals anyway (unstyled flash instead of blank ..."]
    S4 -. edge .-> B1["CSS error event -> treated as done for that link"]
```

Rendered image: [`graphs/critical-css.png`](graphs/critical-css.png) (regenerate with `mmdc -i graphs/critical-css.mmd -o graphs/critical-css.png`).

## Extraneous elements, observations & potentially missing steps

- Gate is production-only (import.meta.env.PROD) because dev critical-CSS lifecycle conflicts — dev pages can flash unstyled, by design.
- Font <link rel=preload> set (Lora/Sakkal Majalla, root links()) compensates font-swap shifts that the gate would otherwise expose.
- All resets live in @layer base so they cannot beat layered utilities (documented bug history in file header).

## Tooling evidence

csp.server CSP_STYLE_HASH derivation edge in code2flow graph.
