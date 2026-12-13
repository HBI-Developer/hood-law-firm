# Loading Overlay & Animated Navigation

> Flow id: `loading-navigation` · Diagram: [`graphs/loading-navigation.png`](graphs/loading-navigation.png) · Mermaid source: [`graphs/loading-navigation.mmd`](graphs/loading-navigation.mmd)

## Entry point

- app/components/ImagesLoadMonitor/index.tsx (wraps MainLayout)
- app/components/NavLink/index.tsx handleNavigation
- app/store/slices/loading.ts reducers

## Associated files

- `app/components/ImagesLoadMonitor/index.tsx`
- `app/components/LoadingScreen/index.tsx`
- `app/components/NavLink/index.tsx`
- `app/hooks/useImagesTracker.ts`
- `app/store/slices/loading.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `ImagesLoadMonitor` | `app/components/ImagesLoadMonitor/index.tsx` |
| `LoadingScreen` | `app/components/LoadingScreen/index.tsx` |
| `NavLink` | `app/components/NavLink/index.tsx` |
| `useImagesTracker` | `app/hooks/useImagesTracker.ts` |
| `inViewport (internal)` | `app/hooks/useImagesTracker.ts` |
| `shouldTrack (internal)` | `app/hooks/useImagesTracker.ts` |
| `detach (internal)` | `app/hooks/useImagesTracker.ts` |
| `settleIfDone (internal)` | `app/hooks/useImagesTracker.ts` |
| `forceSettle (internal)` | `app/hooks/useImagesTracker.ts` |
| `attach (internal)` | `app/hooks/useImagesTracker.ts` |
| `scan (internal)` | `app/hooks/useImagesTracker.ts` |

## Execution flow diagram

```text
ENTRY: app/components/ImagesLoadMonitor/index.tsx (wraps MainLayout)
  also: app/components/NavLink/index.tsx handleNavigation
  also: app/store/slices/loading.ts reducers
+-- NavLink click (primary button, no modifiers): preventDefault; if already on target -> smooth scroll top; else markPendingNavigation + setTimeout(ANIMATION_DURATION) -> generation check -> onClick -> navigate(to)
+-- LanguageSwitcher uses the same markPendingNavigation+timer pattern (see language-switch flow)
+-- ImagesLoadMonitor: navigation.state==='loading' -> dispatch isLoading() (bumps generation, clears pending flag); pathname change without loading state -> also isLoading()
+-- Hide: when !loading? no — when loading && !pendingNavigation && nav idle && critical images loaded (useImagesTracker criticalOnly+3s watchdog) -> wait remaining fade time -> isLoaded()
+-- useImagesTracker: MutationObserver re-scan (childList/subtree/src attr), attaches load/error listeners, cached images (complete) settle immediately, detach on settle/remove/unmount; ignoreSelector keeps overlay logo out
+-- Hard cap: 8s interval backstop dispatches isLoaded() regardless of bookkeeping loops
+-- LoadingScreen: first paint instant visible; later cycles mount transparent -> rAF fade-in; ripple interval 700ms (keeps last 3); close fades out then unmounts after 300ms
`- MainLayout effect toggles html.is-scroll-locked while loading (dialogs manage their own lock)
`-- END

Error / edge branches:
  * Navigation superseded (generation changed) -> pending timer no-ops
  * Navigation finishes with no pathname change (failed/superseded) -> navigationWasLoading releases pending flag so hide timer is not gated forever (8s cap backstop)
  * Stalled CDN image -> 3s forceSettle in tracker
```

## Execution summary

1. NavLink click (primary button, no modifiers): preventDefault; if already on target -> smooth scroll top; else markPendingNavigation + setTimeout(ANIMATION_DURATION) -> generation check -> onClick -> navigate(to)
2. LanguageSwitcher uses the same markPendingNavigation+timer pattern (see language-switch flow)
3. ImagesLoadMonitor: navigation.state==='loading' -> dispatch isLoading() (bumps generation, clears pending flag); pathname change without loading state -> also isLoading()
4. Hide: when !loading? no — when loading && !pendingNavigation && nav idle && critical images loaded (useImagesTracker criticalOnly+3s watchdog) -> wait remaining fade time -> isLoaded()
5. useImagesTracker: MutationObserver re-scan (childList/subtree/src attr), attaches load/error listeners, cached images (complete) settle immediately, detach on settle/remove/unmount; ignoreSelector keeps overlay logo out
6. Hard cap: 8s interval backstop dispatches isLoaded() regardless of bookkeeping loops
7. LoadingScreen: first paint instant visible; later cycles mount transparent -> rAF fade-in; ripple interval 700ms (keeps last 3); close fades out then unmounts after 300ms
8. MainLayout effect toggles html.is-scroll-locked while loading (dialogs manage their own lock)

Error / edge branches:

- Navigation superseded (generation changed) -> pending timer no-ops
- Navigation finishes with no pathname change (failed/superseded) -> navigationWasLoading releases pending flag so hide timer is not gated forever (8s cap backstop)
- Stalled CDN image -> 3s forceSettle in tracker

## Mermaid chart

```mermaid
flowchart TD
    S0["NavLink click (primary button, no modifiers): preventDefault; if already..."]
    S1["LanguageSwitcher uses the same markPendingNavigation+timer pattern (see ..."]
    S2["ImagesLoadMonitor: navigation.state==='loading' -> dispatch isLoading() ..."]
    S3["Hide: when !loading? no — when loading && !pendingNavigation && nav idle..."]
    S4["useImagesTracker: MutationObserver re-scan (childList/subtree/src attr),..."]
    S5["Hard cap: 8s interval backstop dispatches isLoaded() regardless of bookk..."]
    S6["LoadingScreen: first paint instant visible; later cycles mount transpare..."]
    S7["MainLayout effect toggles html.is-scroll-locked while loading (dialogs m..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> S7
    S7 --> END(["done"])
    S7 -. edge .-> B0["Navigation superseded (generation changed) -> pending timer no-ops"]
    S7 -. edge .-> B1["Navigation finishes with no pathname change (failed/superseded) -> navig..."]
    S7 -. edge .-> B2["Stalled CDN image -> 3s forceSettle in tracker"]
```

Rendered image: [`graphs/loading-navigation.png`](graphs/loading-navigation.png) (regenerate with `mmdc -i graphs/loading-navigation.mmd -o graphs/loading-navigation.png`).

## Extraneous elements, observations & potentially missing steps

- Four ad-hoc timers govern one UX (NavLink 300ms, Switcher 300ms, hide remaining-fade, LoadingScreen unmount, tracker watchdog 3s, hard cap 8s) — works, but constants are scattered (ANIMATION_DURATION shared, others local).
- useImagesTracker internal helpers (scan/attach/detach...) are flagged dead by cgc — false positives (closure-internal).
- LoadingScreen isFirstTime ref: very first overlay has no fade-in (above-the-fold paint), later cycles fade — deliberate.

## Tooling evidence

code2flow: ImagesLoadMonitor->useImagesTracker/isLoading/isLoaded edges; 0x profile includes tracker on every SSR page client boot (dev only).
