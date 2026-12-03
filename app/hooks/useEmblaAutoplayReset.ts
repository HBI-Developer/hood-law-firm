import type { EmblaCarouselType } from "embla-carousel";
import { useEffect } from "react";

/** Restarts the autoplay countdown after any manual or programmatic slide change. */
export function useEmblaAutoplayReset(emblaApi: EmblaCarouselType | undefined): void {
  useEffect(() => {
    if (!emblaApi) return;

    const resetAutoplay = () => emblaApi.plugins().autoplay?.reset();

    emblaApi.on("select", resetAutoplay);
    emblaApi.on("reInit", resetAutoplay);

    return () => {
      emblaApi.off("select", resetAutoplay);
      emblaApi.off("reInit", resetAutoplay);
    };
  }, [emblaApi]);
}
