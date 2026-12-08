import type { EmblaCarouselType } from "embla-carousel";
import { useEffect } from "react";

export type EmblaWheelMode = "prefer-x" | "horizontal-only";

/**
 * Maps wheel gestures to Embla navigation.
 *
 * - `prefer-x`: use deltaX when present, otherwise deltaY.
 * - `horizontal-only`: act only when horizontal movement dominates.
 */
export function useEmblaWheel(emblaApi: EmblaCarouselType | undefined, mode: EmblaWheelMode): void {
  useEffect(() => {
    if (!emblaApi) return;

    const container = emblaApi.rootNode();

    const handleWheel = (event: WheelEvent) => {
      let delta: number;

      if (mode === "horizontal-only") {
        if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
        delta = event.deltaX;
      } else {
        delta = event.deltaX !== 0 ? event.deltaX : event.deltaY;
      }

      if (delta === 0) return;

      event.preventDefault();

      // Stryker disable next-line EqualityOperator: delta === 0 returned above
      if (delta > 0) {
        emblaApi.scrollNext();
      } else {
        emblaApi.scrollPrev();
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });

    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, [emblaApi, mode]);
}
