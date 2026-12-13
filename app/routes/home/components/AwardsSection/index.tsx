import type { InferSelectModel } from "drizzle-orm";
import AutoScroll from "embla-carousel-auto-scroll";
import useEmblaCarousel from "embla-carousel-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetcher, useLoaderData } from "react-router";
import { DataEmptyState, DataErrorState } from "~/components";
import type { awards } from "~/databases/schema";
import { ignorePromise } from "~/utils/promises";

const SLIDE_HEIGHT = 108;
const SLIDE_PADDING = 32;
const SLIDE_SPACING = 40;
const FALLBACK_WIDTH = 200;
const MARQUEE_SLIDES = 5;
const MARQUEE_DURATION_MS = 30000;
const FRAMES_PER_SECOND = 60;

type SlideWidthMap = Record<number, number>;

function preloadDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: FALLBACK_WIDTH - SLIDE_PADDING, height: SLIDE_HEIGHT });
    img.src = src;
  });
}

export default function AwardsSection() {
  const { t, i18n } = useTranslation(),
    isRtl = i18n.language === "ar",
    loaderData = useLoaderData(),
    fetcher = useFetcher(),
    AWARDS = fetcher.data?.awards ?? loaderData.awards,
    awardsError = fetcher.data?.awardsError ?? loaderData.awardsError,
    isLoading = fetcher.state !== "idle",
    [slideWidths, setSlideWidths] = useState<SlideWidthMap | null>(null),
    handleRetry = () => {
      void fetcher.load(window.location.pathname);
    },
    autoScrollSpeed = useMemo(() => {
      if (!slideWidths) return 1;

      const widths = Object.values(slideWidths);
      if (widths.length === 0) return 1;

      const averageWidth = widths.reduce((sum, width) => sum + width, 0) / widths.length;
      const distance = MARQUEE_SLIDES * (averageWidth + SLIDE_SPACING);

      return Math.max(0.5, distance / ((MARQUEE_DURATION_MS / 1000) * FRAMES_PER_SECOND));
    }, [slideWidths]),
    [emblaRef, emblaApi] = useEmblaCarousel(
      {
        loop: true,
        align: "start",
        dragFree: true,
        direction: isRtl ? "rtl" : "ltr",
      },
      [
        AutoScroll({
          startDelay: 100,
          speed: autoScrollSpeed,
          stopOnMouseEnter: true,
          stopOnInteraction: false,
          stopOnFocusIn: false,
        }),
      ],
    );

  // Pause while hovered or dragged; resume only after the pointer leaves
  // (mouse) or 3s after the carousel settles (touch). Android Chrome can
  // synthesize mouse-enter before a touch drag, so pointer state is tracked
  // explicitly instead of relying on AutoScroll's mouse-enter handling alone.
  useEffect(() => {
    if (!emblaApi) return;

    const root = emblaApi.rootNode();
    let resumeTimer: ReturnType<typeof setTimeout> | null = null;
    let hovered = false;
    let dragging = false;

    const clearResume = () => {
      if (resumeTimer !== null) {
        clearTimeout(resumeTimer);
        resumeTimer = null;
      }
    };
    const stop = () => emblaApi.plugins().autoScroll?.stop();
    const play = () => emblaApi.plugins().autoScroll?.play();
    const scheduleResume = () => {
      clearResume();
      if (hovered || dragging) return;
      resumeTimer = setTimeout(() => {
        resumeTimer = null;
        if (!hovered && !dragging) play();
      }, 3000);
    };
    const handleMouseEnter = () => {
      hovered = true;
      clearResume();
      stop();
    };
    const handleMouseLeave = () => {
      hovered = false;
      if (!dragging) {
        clearResume();
        play();
      }
    };
    const handlePointerDown = () => {
      dragging = true;
      clearResume();
      stop();
    };
    const handlePointerEnd = () => {
      if (!dragging) return;
      dragging = false;
      scheduleResume();
    };

    root.addEventListener("mouseenter", handleMouseEnter);
    root.addEventListener("mouseleave", handleMouseLeave);
    root.addEventListener("pointerdown", handlePointerDown, { capture: true });
    window.addEventListener("pointerup", handlePointerEnd, { capture: true });
    window.addEventListener("pointercancel", handlePointerEnd, { capture: true });
    emblaApi.on("settle", scheduleResume);

    return () => {
      clearResume();
      root.removeEventListener("mouseenter", handleMouseEnter);
      root.removeEventListener("mouseleave", handleMouseLeave);
      root.removeEventListener("pointerdown", handlePointerDown, { capture: true });
      window.removeEventListener("pointerup", handlePointerEnd, { capture: true });
      window.removeEventListener("pointercancel", handlePointerEnd, { capture: true });
      emblaApi.off("settle", scheduleResume);
    };
  }, [emblaApi]);

  useEffect(() => {
    if (!AWARDS || AWARDS.length === 0) return;

    let cancelled = false;

    ignorePromise(
      (async () => {
        const entries = await Promise.all(
          AWARDS.map(async (award: InferSelectModel<typeof awards>) => {
            try {
              const { width, height } = await preloadDimensions(award.image);
              const slideWidth = Math.round((width / height) * SLIDE_HEIGHT) + SLIDE_PADDING;
              return [award.id, slideWidth] as const;
            } catch {
              return [award.id, FALLBACK_WIDTH] as const;
            }
          }),
        );

        if (!cancelled) {
          setSlideWidths(Object.fromEntries(entries));
        }
      })(),
      "awards image preload",
    );

    return () => {
      cancelled = true;
    };
  }, [AWARDS]);

  return (
    <section className="py-16 md:py-24 bg-white overflow-hidden select-none awards-section">
      <div className="container mx-auto px-6 mb-12 text-center">
        <h2 className="text-2xl md:text-3xl font-primary font-bold text-secondary/80 uppercase tracking-[0.2em]">
          {t("awards.title")}
        </h2>
        <div className="w-16 md:w-24 h-1 bg-side-2 mx-auto mt-4" />
      </div>

      <div className="container">
        {awardsError ? (
          <DataErrorState onRetry={handleRetry} className="bg-stone-50" loading={isLoading} />
        ) : AWARDS.length === 0 ? (
          <DataEmptyState message={t("errors.no_data_awards")} className="bg-stone-50/50" />
        ) : (
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 w-20 md:w-40 bg-linear-to-r from-white to-transparent z-10 pointer-events-none" />
            <div className="absolute inset-y-0 right-0 w-20 md:w-40 bg-linear-to-l from-white to-transparent z-10 pointer-events-none" />

            <div ref={emblaRef} className="embla cursor-grab active:cursor-grabbing">
              <div className="embla__container">
                {AWARDS.map((award: InferSelectModel<typeof awards>) => {
                  return (
                    <div
                      key={award.id}
                      className="embla__slide h-28 md:h-24 relative"
                      style={
                        {
                          "--slide-width": slideWidths ? `${slideWidths[award.id]}px` : undefined,
                        } as React.CSSProperties
                      }
                      title={award.name}
                    >
                      <div className="h-full px-4 grayscale-0 opacity-100 md:opacity-50 md:grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-500 transform hover:scale-110 origin-center">
                        <img
                          src={award.image}
                          alt={award.name}
                          width={160}
                          height={100}
                          className="h-full w-auto object-contain pointer-events-none block"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
