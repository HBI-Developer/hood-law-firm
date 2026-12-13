# Home Page

> Flow id: `home-page` · Diagram: [`graphs/home-page.png`](graphs/home-page.png) · Mermaid source: [`graphs/home-page.mmd`](graphs/home-page.mmd)

## Entry point

- app/routes/home/index.tsx loader + Home (route ':lang/index')

## Associated files

- `app/routes/home/components/AwardsSection/index.tsx`
- `app/routes/home/components/HeroSection/index.tsx`
- `app/routes/home/components/MapSection/index.tsx`
- `app/routes/home/components/StatCard/index.tsx`
- `app/routes/home/components/StatsSection/index.tsx`
- `app/routes/home/components/TestimonialsSection/index.tsx`
- `app/routes/home/components/VideoPlayer/index.tsx`
- `app/routes/home/components/index.ts`
- `app/routes/home/index.tsx`
- `app/utils/promises.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `AwardsSection` | `app/routes/home/components/AwardsSection/index.tsx` |
| `HeroSection` | `app/routes/home/components/HeroSection/index.tsx` |
| `MapSection` | `app/routes/home/components/MapSection/index.tsx` |
| `StatCard` | `app/routes/home/components/StatCard/index.tsx` |
| `StatsSection` | `app/routes/home/components/StatsSection/index.tsx` |
| `TestimonialsSection` | `app/routes/home/components/TestimonialsSection/index.tsx` |
| `VideoPlayer` | `app/routes/home/components/VideoPlayer/index.tsx` |
| `loader` | `app/routes/home/index.tsx` |
| `meta` | `app/routes/home/index.tsx` |
| `Home` | `app/routes/home/index.tsx` |
| `ignorePromise` | `app/utils/promises.ts` |
| `safePlay` | `app/utils/promises.ts` |

## Execution flow diagram

```text
ENTRY: app/routes/home/index.tsx loader + Home (route ':lang/index')
+-- Loader (parallel-ish sequential awaits): hooddb.getStats(lang), getAwards(), getTestimonials(lang) — each returns [data, errorFlag]
+-- metaTags hand-built {title: t('home'), description: t('description')} (not pageMetaTags — see seo-meta flow)
+-- Home renders HeroSection, StatsSection, AwardsSection, TestimonialsSection, MapSection in order
+-- StatsSection reads loader data; error -> DataErrorState (+retry reload), empty -> DataEmptyState
+-- AwardsSection: embla AutoScroll marquee; preloadDimensions() measures image sizes before_sizing slides (SLIDE_HEIGHT/spacing constants); settle event pauses/resumes autoscroll
+-- TestimonialsSection: embla Autoplay carousel + useEmblaWheel('horizontal-only') + useEmblaAutoplayReset
`- HeroSection hosts VideoPlayer (safePlay/pause toggle via utils/promises) and MapSection embeds EMBED_MAP_LINK iframe
`-- END

Error / edge branches:
  * Section DB error -> per-section DataErrorState with retry (window.location.reload), page still renders
  * Empty collections -> DataEmptyState messages, no crash
```

## Execution summary

1. Loader (parallel-ish sequential awaits): hooddb.getStats(lang), getAwards(), getTestimonials(lang) — each returns [data, errorFlag]
2. metaTags hand-built {title: t('home'), description: t('description')} (not pageMetaTags — see seo-meta flow)
3. Home renders HeroSection, StatsSection, AwardsSection, TestimonialsSection, MapSection in order
4. StatsSection reads loader data; error -> DataErrorState (+retry reload), empty -> DataEmptyState
5. AwardsSection: embla AutoScroll marquee; preloadDimensions() measures image sizes before_sizing slides (SLIDE_HEIGHT/spacing constants); settle event pauses/resumes autoscroll
6. TestimonialsSection: embla Autoplay carousel + useEmblaWheel('horizontal-only') + useEmblaAutoplayReset
7. HeroSection hosts VideoPlayer (safePlay/pause toggle via utils/promises) and MapSection embeds EMBED_MAP_LINK iframe

Error / edge branches:

- Section DB error -> per-section DataErrorState with retry (window.location.reload), page still renders
- Empty collections -> DataEmptyState messages, no crash

## Mermaid chart

```mermaid
flowchart TD
    S0["Loader (parallel-ish sequential awaits): hooddb.getStats(lang), getAward..."]
    S1["metaTags hand-built {title: t('home'), description: t('description')} (n..."]
    S2["Home renders HeroSection, StatsSection, AwardsSection, TestimonialsSecti..."]
    S3["StatsSection reads loader data; error -> DataErrorState (+retry reload),..."]
    S4["AwardsSection: embla AutoScroll marquee; preloadDimensions() measures im..."]
    S5["TestimonialsSection: embla Autoplay carousel + useEmblaWheel('horizontal..."]
    S6["HeroSection hosts VideoPlayer (safePlay/pause toggle via utils/promises)..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 --> END(["done"])
    S6 -. edge .-> B0["Section DB error -> per-section DataErrorState with retry (window.locati..."]
    S6 -. edge .-> B1["Empty collections -> DataEmptyState messages, no crash"]
```

Rendered image: [`graphs/home-page.png`](graphs/home-page.png) (regenerate with `mmdc -i graphs/home-page.mmd -o graphs/home-page.png`).

## Extraneous elements, observations & potentially missing steps

- Loader awaits sequentially (stats -> awards -> testimonials) although independent; Promise.all would parallelize (cached lists make this cheap after first hit, but cold start serializes 3 queries).
- AwardsSection's dimension preloading + marquee duplication (MARQUEE_SLIDES=5 copies) is the most complex client logic on the page; preloadDimensions failures would fall back to FALLBACK_WIDTH.
- VideoPlayer uses safePlay (promises.ts assigned here) — autoplay rejection swallowed with console.warn.

## Tooling evidence

0x dev profile: /en and /ar home SSR exercised getStats/getAwards/getTestimonials; cgc file graph home/index -> constants.server.
