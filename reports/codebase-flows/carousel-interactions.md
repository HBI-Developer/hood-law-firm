# Carousel (Embla) Interaction Hooks

> Flow id: `carousel-interactions` · Diagram: [`graphs/carousel-interactions.png`](graphs/carousel-interactions.png) · Mermaid source: [`graphs/carousel-interactions.mmd`](graphs/carousel-interactions.mmd)

## Entry point

- app/hooks/useEmblaWheel.ts
- app/hooks/useEmblaAutoplayReset.ts

## Associated files

- `app/hooks/useEmblaAutoplayReset.ts`
- `app/hooks/useEmblaWheel.ts`

## Functions in this flow

| Function / export | Defined in |
|---|---|
| `useEmblaAutoplayReset` | `app/hooks/useEmblaAutoplayReset.ts` |
| `useEmblaWheel` | `app/hooks/useEmblaWheel.ts` |

## Execution flow diagram

```text
ENTRY: app/hooks/useEmblaWheel.ts
  also: app/hooks/useEmblaAutoplayReset.ts
+-- useEmblaWheel(api, mode): wheel listener on embla root node (passive:false so preventDefault works)
+-- prefer-x: delta = deltaX || deltaY; horizontal-only: ignore unless |deltaX|>|deltaY|; 0 -> return; >0 scrollNext else scrollPrev
+-- useEmblaAutoplayReset(api): on 'select' and 'reInit' -> plugins().autoplay?.reset() (restart countdown after manual/programmatic change)
`- Consumers: TestimonialsSection (horizontal-only), TeamSection (prefer-x); AwardsSection uses its own AutoScroll play/stop-on-settle logic instead (home flow)
`-- END

Error / edge branches:
  * api undefined (not yet initialized) -> effect no-ops until api arrives
  * Autoplay plugin absent -> optional chain no-op
```

## Execution summary

1. useEmblaWheel(api, mode): wheel listener on embla root node (passive:false so preventDefault works)
2. prefer-x: delta = deltaX || deltaY; horizontal-only: ignore unless |deltaX|>|deltaY|; 0 -> return; >0 scrollNext else scrollPrev
3. useEmblaAutoplayReset(api): on 'select' and 'reInit' -> plugins().autoplay?.reset() (restart countdown after manual/programmatic change)
4. Consumers: TestimonialsSection (horizontal-only), TeamSection (prefer-x); AwardsSection uses its own AutoScroll play/stop-on-settle logic instead (home flow)

Error / edge branches:

- api undefined (not yet initialized) -> effect no-ops until api arrives
- Autoplay plugin absent -> optional chain no-op

## Mermaid chart

```mermaid
flowchart TD
    S0["useEmblaWheel(api, mode): wheel listener on embla root node (passive:fal..."]
    S1["prefer-x: delta = deltaX || deltaY; horizontal-only: ignore unless |delt..."]
    S2["useEmblaAutoplayReset(api): on 'select' and 'reInit' -> plugins().autopl..."]
    S3["Consumers: TestimonialsSection (horizontal-only), TeamSection (prefer-x)..."]
    S0 --> S1
    S1 --> S2
    S2 --> S3
    S3 --> END(["done"])
    S3 -. edge .-> B0["api undefined (not yet initialized) -> effect no-ops until api arrives"]
    S3 -. edge .-> B1["Autoplay plugin absent -> optional chain no-op"]
```

Rendered image: [`graphs/carousel-interactions.png`](graphs/carousel-interactions.png) (regenerate with `mmdc -i graphs/carousel-interactions.mmd -o graphs/carousel-interactions.png`).

## Extraneous elements, observations & potentially missing steps

- Two different autoplay-management styles (hook reset vs Awards inline settle resume) — consolidation candidate.
- Wheel handler calls preventDefault on every non-zero delta in prefer-x mode, hijacking vertical page scroll over the carousel — intentional for testimonials? (horizontal-only on Testimonials mitigates; TeamSection prefer-x still traps vertical scroll over the team carousel.)

## Tooling evidence

code2flow nodes useEmblaWheel/useEmblaAutoplayReset; grep consumers above.
