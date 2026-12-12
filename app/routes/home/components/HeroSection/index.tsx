import { Icon as Iconify } from "@iconify/react";
import { useState } from "react";
import { Button } from "react-aria-components";
import { preconnect } from "react-dom";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import {
  INTRO_VIDEO_DRIVE_EMBED_URL,
  INTRO_VIDEO_DRIVE_URL,
  INTRO_VIDEO_POSTER,
  INTRO_VIDEO_URL,
} from "~/constants";
import VideoPlayer from "../VideoPlayer";

export default function HeroSection() {
  const { t, i18n } = useTranslation(),
    [isVideoMode, setIsVideoMode] = useState(false),
    navigate = useNavigate(),
    { lang } = useParams(),
    // Warm the Archive.org media origin on intent (hover/focus) so playback
    // starts fast, without paying for it on every plain page view. The Drive
    // fallback origin is preconnected only if that fallback is actually used.
    warmVideoOrigin = () => preconnect("https://archive.org");

  return (
    <section
      id="hero"
      className="hero-section relative min-h-[calc(100svh-4.5rem)] md:h-[90vh] md:min-h-0 w-full overflow-hidden bg-secondary flex items-center justify-center"
    >
      <div
        className={`absolute inset-0 transition-transform duration-1000 ${isVideoMode ? "scale-110 blur-sm" : "scale-100"}`}
      >
        <img
          src="/images/home-hero.jpg"
          alt="Hood bin Adel Law Firm"
          width={2000}
          height={1335}
          className="w-full h-full object-cover opacity-60"
          fetchPriority="high"
          decoding="async"
        />
        <div className="absolute inset-0 bg-linear-to-b from-secondary/80 via-secondary/40 to-secondary" />
      </div>

      {isVideoMode && (
        <VideoPlayer
          src={INTRO_VIDEO_URL}
          fallbackSrc={INTRO_VIDEO_DRIVE_URL}
          embedSrc={INTRO_VIDEO_DRIVE_EMBED_URL}
          poster={INTRO_VIDEO_POSTER}
          onClose={() => setIsVideoMode(false)}
        />
      )}

      <div className="hero-content relative z-10 container mx-auto px-6 py-16 text-center md:py-0">
        <div className="max-w-4xl mx-auto flex flex-col items-center">
          <h1
            className={`
              hero-title leading-tight transition-all duration-700 ease-in-out text-primary
              ${
                isVideoMode
                  ? "text-xl md:text-2xl opacity-80 -translate-y-32 mb-4"
                  : "text-4xl min-[400px]:text-5xl md:text-8xl mb-6 font-bold"
              }
              ${i18n.language === "ar" ? "font-secondary" : "font-primary italic"}
            `}
          >
            {t("hero.name")}
          </h1>

          <div
            className={`transition-all duration-500 ${isVideoMode ? "opacity-0 invisible scale-95" : "opacity-100 visible scale-100"}`}
          >
            <h2 className="hero-subtitle text-side-2 text-xl md:text-2xl font-secondary mb-6 tracking-widest uppercase">
              {t("hero.lawfirm")}
            </h2>

            <p className="hero-desc max-w-2xl mx-auto text-lg md:text-xl text-primary/80 font-secondary mb-10 leading-relaxed text-justify [text-align-last:center]">
              {t("hero.description")}
            </p>

            <div className="hero-cta flex flex-wrap justify-center gap-4">
              <Button
                onHoverStart={warmVideoOrigin}
                onFocus={warmVideoOrigin}
                onPress={() => setIsVideoMode(true)}
                className="group flex items-center gap-3 px-8 py-4 bg-side-2 text-secondary font-bold rounded-sm hover:bg-white transition-all cursor-pointer"
              >
                <Iconify
                  icon="heroicons:play-circle-16-solid"
                  fontSize={24}
                  className="group-hover:scale-110 transition-transform"
                />
                {t("hero.watch_video")}
              </Button>

              <Button
                className="px-8 py-4 border border-primary/20 text-primary font-bold rounded-sm hover:bg-primary/10 transition-all cursor-pointer"
                onClick={() => navigate(`/${lang}/contact#contact`)}
              >
                {t("hero.consult")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
