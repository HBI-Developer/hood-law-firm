# Error Handling: Boundaries, 404 & Data States

> Flow id: `error-handling` · Diagram: [`graphs/error-handling.png`](graphs/error-handling.png) · Mermaid source: [`graphs/error-handling.mmd`](graphs/error-handling.mmd)

## Entry point

- app/routes/not-found/index.tsx (route '*')
- app/root.tsx ErrorBoundary
- route ErrorBoundary exports (blog/careers/contact), app/components/RouteErrorBoundary

## Associated files

- `app/components/DataEmptyState/index.tsx`
- `app/components/DataErrorState/index.tsx`
- `app/components/RouteErrorBoundary/index.tsx`
- `app/routes/blog/components/BlogErrorBoundary/index.tsx`
- `app/routes/careers/components/CareersErrorBoundary/index.tsx`
- `app/routes/contact/components/ContactErrorBoundary/index.tsx`
- `app/routes/not-found/index.tsx`
- `app/routes/service/components/ErrorView/index.tsx`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `DataEmptyState` | `app/components/DataEmptyState/index.tsx` |
| `DataErrorState` | `app/components/DataErrorState/index.tsx` |
| `RouteErrorBoundary` | `app/components/RouteErrorBoundary/index.tsx` |
| `BlogErrorBoundary` | `app/routes/blog/components/BlogErrorBoundary/index.tsx` |
| `CareersErrorBoundary` | `app/routes/careers/components/CareersErrorBoundary/index.tsx` |
| `ContactErrorBoundary` | `app/routes/contact/components/ContactErrorBoundary/index.tsx` |
| `NotFound` | `app/routes/not-found/index.tsx` |
| `ErrorView` | `app/routes/service/components/ErrorView/index.tsx` |

## Execution flow diagram

```text
ENTRY: app/routes/not-found/index.tsx (route '*')
  also: app/root.tsx ErrorBoundary
  also: route ErrorBoundary exports (blog/careers/contact), app/components/RouteErrorBoundary
+-- Unmatched URL -> '*' route renders NotFound directly (inside MainLayout? No — outside ':lang' layout; root Layout chrome still applies)
+-- Thrown loader data (404/500 from article/legal/service/blog/careers loaders) -> nearest route ErrorBoundary: Blog/Careers wrap shared RouteErrorBoundary; Contact adds offlineHint; others bubble to root
+-- Root ErrorBoundary: isRouteErrorResponse 404 -> <NotFound/>; other statuses -> generic page with status code, details (statusText or DEV-only message+stack), localized back-home button
+-- RouteErrorBoundary (shared): localized error card + retry (revalidator.revalidate or reload per variant) for route-level failures
`- Inline data states (not boundaries): DataErrorState with onRetry+loading spinner and DataEmptyState used by home Stats/Awards sections and services list when loader returns errorFlag/empty instead of throwing
`-- END

Error / edge branches:
  * 404 route-error anywhere -> NotFound component (not root generic page)
  * DEV errors show stack <pre>; production shows statusText only
```

## Execution summary

1. Unmatched URL -> '*' route renders NotFound directly (inside MainLayout? No — outside ':lang' layout; root Layout chrome still applies)
2. Thrown loader data (404/500 from article/legal/service/blog/careers loaders) -> nearest route ErrorBoundary: Blog/Careers wrap shared RouteErrorBoundary; Contact adds offlineHint; others bubble to root
3. Root ErrorBoundary: isRouteErrorResponse 404 -> <NotFound/>; other statuses -> generic page with status code, details (statusText or DEV-only message+stack), localized back-home button
4. RouteErrorBoundary (shared): localized error card + retry (revalidator.revalidate or reload per variant) for route-level failures
5. Inline data states (not boundaries): DataErrorState with onRetry+loading spinner and DataEmptyState used by home Stats/Awards sections and services list when loader returns errorFlag/empty instead of throwing

Error / edge branches:

- 404 route-error anywhere -> NotFound component (not root generic page)
- DEV errors show stack <pre>; production shows statusText only

## Mermaid chart

```mermaid
flowchart TD
    S0["Unmatched URL -> '*' route renders NotFound directly (inside MainLayout?..."]
    S1["Thrown loader data (404/500 from article/legal/service/blog/careers load..."]
    S2["Root ErrorBoundary: isRouteErrorResponse 404 -> <NotFound/>; other statu..."]
    S3["RouteErrorBoundary (shared): localized error card + retry (revalidator.r..."]
    S4["Inline data states (not boundaries): DataErrorState with onRetry+loading..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> END(["done"])
    S4 -. edge .-> B0["404 route-error anywhere -> NotFound component (not root generic page)"]
    S4 -. edge .-> B1["DEV errors show stack <pre>; production shows statusText only"]
```

Rendered image: [`graphs/error-handling.png`](graphs/error-handling.png) (regenerate with `mmdc -i graphs/error-handling.mmd -o graphs/error-handling.png`).

## Extraneous elements, observations & potentially missing steps

- Two error philosophies coexist: loaders either THROW (blog 500, careers 500, article/legal/service 404) -> boundaries, or RETURN errorFlag (home/about/services/contact) -> inline DataErrorState. Consistent within page type but worth documenting as the house rule.
- Service page mixes both: throw 404 for missing, errorFlag+ErrorView for DB error.
- Retry semantics differ: RouteErrorBoundary revalidates via router; service ErrorView and section DataErrorState reload the whole page (window.location.reload). Standardizing on revalidation would be smoother.
- cgc dead-code flags most boundary components as unreferenced — false positives (framework-invoked exports).

## Tooling evidence

code2flow: RouteErrorBoundary used by Careers/Contact boundaries; Data*State edges from Stats/Awards/Services sections.
