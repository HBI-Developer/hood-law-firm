import { Icon as Iconify } from "@iconify/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { preconnect } from "react-dom";
import { useTranslation } from "react-i18next";
import { safePlay } from "~/utils/promises";
import { formatVideoTime } from "~/utils/time";
import { initialVideoStage, nextVideoStage, type VideoPlaybackStage } from "~/utils/videoFallback";

interface VideoPlayerProps {
  /** Primary direct stream (Internet Archive). */
  src: string;
  /** Fallback direct stream (Google Drive), tried when the primary fails. */
  fallbackSrc?: string;
  /** Last-resort embed (Google Drive `/preview`). */
  embedSrc?: string;
  poster?: string;
  onClose: () => void;
}

/** True when this browser can decode the H.264/AAC MP4 stream natively. */
function supportsNativeMp4(): boolean {
  if (typeof document === "undefined") return false;
  const probe = document.createElement("video");
  return Boolean(
    probe.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"') ||
      probe.canPlayType("video/mp4"),
  );
}

export default function VideoPlayer({
  src,
  fallbackSrc,
  embedSrc,
  poster,
  onClose,
}: VideoPlayerProps) {
  const { t } = useTranslation(),
    videoRef = useRef<HTMLVideoElement>(null),
    panelRef = useRef<HTMLDivElement>(null),
    previouslyFocused = useRef<HTMLElement | null>(null),
    autoplayAttempted = useRef(false),
    onCloseRef = useRef(onClose),
    [isPlaying, setIsPlaying] = useState(false),
    [isEnded, setIsEnded] = useState(false),
    [isMuted, setIsMuted] = useState(false),
    [isBuffering, setIsBuffering] = useState(true),
    [currentTime, setCurrentTime] = useState(0),
    [duration, setDuration] = useState(0),
    // Stage chain: primary direct -> fallback direct -> embed. Codec-less
    // browsers (e.g. Playwright's Chromium) start at the embed instead of
    // failing both direct streams first.
    [stage, setStage] = useState<VideoPlaybackStage>(() =>
      initialVideoStage(supportsNativeMp4(), Boolean(embedSrc)),
    ),
    activeSrc = stage === "fallback" && fallbackSrc ? fallbackSrc : src;

  onCloseRef.current = onClose;

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.ended) {
      video.currentTime = 0;
      safePlay(video);
    } else if (video.paused) safePlay(video);
    else video.pause();
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
  }, []);

  const seekBy = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.min(Math.max(0, video.currentTime + delta), video.duration);
  }, []);

  // No mount-time play(): the media may not be loaded yet, and a premature
  // play() rejects with NotSupportedError. The `autoPlay` attribute plus the
  // one-shot attempt in `onCanPlay` start playback once data is ready; if the
  // browser still blocks it, the poster + play button remain. State follows
  // real media events either way.

  // Dialog behaviour: lock scroll, trap Tab, restore focus, keyboard shortcuts.
  useEffect(() => {
    const previousOverflow = document.documentElement.style.overflowY;
    document.documentElement.style.overflowY = "hidden";
    previouslyFocused.current = document.activeElement as HTMLElement | null;

    const frame = requestAnimationFrame(() => panelRef.current?.focus()),
      focusable = () =>
        Array.from(
          panelRef.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ) ?? [],
        ),
      onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCloseRef.current();
          return;
        }

        if (event.key === "Tab") {
          const items = focusable();
          if (!items.length) return;
          const first = items[0],
            last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
          return;
        }

        // Let focused controls keep their native keyboard behaviour
        // (Space on buttons, arrows on the seek range).
        const target = event.target;
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLButtonElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement
        )
          return;

        if (event.key === " " || event.key === "k" || event.key === "K") {
          event.preventDefault();
          togglePlay();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          seekBy(5);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          seekBy(-5);
        } else if (event.key === "m" || event.key === "M") toggleMute();
      };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.style.overflowY = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [seekBy, toggleMute, togglePlay]);

  /** Advance the source chain after a load failure, resetting per-source state. */
  const handleSourceError = (event: React.SyntheticEvent<HTMLVideoElement>) => {
    const next = nextVideoStage(stage, Boolean(fallbackSrc), Boolean(embedSrc));

    if (import.meta.env.DEV) {
      const video = event.currentTarget;
      console.warn(
        `[video] ${stage} source failed (code ${video.error?.code ?? "?"}, networkState ${video.networkState}); falling back to ${next ?? "none"}`,
      );
    }

    if (!next) {
      setIsBuffering(false);
      return;
    }

    if (next === "fallback") preconnect("https://drive.usercontent.google.com");
    autoplayAttempted.current = false;
    setIsPlaying(false);
    setIsEnded(false);
    setCurrentTime(0);
    setDuration(0);
    setIsBuffering(true);
    setStage(next);
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const value = Number(event.currentTarget.value);
    video.currentTime = value;
    setCurrentTime(value);
    if (value < video.duration) setIsEnded(false);
  };

  const controlButtonClass =
    "p-2 text-primary hover:text-side-2 transition-colors rounded-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-side-2";

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t("video.title")}
      className="fixed inset-0 z-[70] bg-secondary animate-[fade-in_0.5s_ease-out] outline-none"
    >
      {stage === "embed" && embedSrc ? (
        <>
          <iframe
            src={embedSrc}
            title={t("video.title")}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            className="w-full h-full border-0"
          />
          <button
            type="button"
            aria-label={t("video.close")}
            onClick={onClose}
            className={`absolute top-4 end-4 bg-secondary/85 backdrop-blur-md border border-primary/15 ${controlButtonClass}`}
          >
            <Iconify icon="heroicons:x-mark-16-solid" fontSize={24} />
          </button>
        </>
      ) : (
        <>
          {/* biome-ignore lint/a11y/useMediaCaption: decorative video without dialogue */}
          <video
            key={activeSrc}
            ref={videoRef}
            src={activeSrc}
            autoPlay
            playsInline
            preload="auto"
            poster={poster}
            onClick={togglePlay}
            onPlay={() => {
              setIsPlaying(true);
              setIsEnded(false);
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setIsEnded(true);
            }}
            onLoadedMetadata={(event) => {
              setDuration(event.currentTarget.duration || 0);
              setCurrentTime(event.currentTarget.currentTime);
            }}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => setIsBuffering(false)}
            onCanPlay={(event) => {
              setIsBuffering(false);
              const video = event.currentTarget;
              if (!autoplayAttempted.current && video.paused && !video.ended) {
                autoplayAttempted.current = true;
                safePlay(video);
              }
            }}
            onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
            onError={handleSourceError}
            className="w-full h-full object-contain cursor-pointer"
          />

          {isBuffering && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none text-primary">
              <Iconify
                icon="heroicons:arrow-path"
                fontSize={36}
                className="animate-spin text-side-2"
              />
              <span className="font-secondary text-primary/80">{t("video.loading")}</span>
            </div>
          )}

          {!isBuffering && !isPlaying && !isEnded && (
            <button
              type="button"
              aria-label={t("video.play")}
              onClick={togglePlay}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-5 rounded-full bg-side-2 text-secondary hover:bg-white hover:scale-105 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-side-2 shadow-2xl"
            >
              <Iconify icon="heroicons:play-16-solid" fontSize={36} />
            </button>
          )}

          <div className="absolute bottom-4 inset-x-4 sm:bottom-6 sm:inset-x-6 mx-auto max-w-3xl bg-secondary/85 backdrop-blur-md border border-primary/15 rounded-sm px-4 py-3 text-primary shadow-2xl">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={t(isEnded ? "video.replay" : isPlaying ? "video.pause" : "video.play")}
                onClick={togglePlay}
                className={controlButtonClass}
              >
                <Iconify
                  icon={
                    isEnded
                      ? "heroicons:arrow-path-16-solid"
                      : isPlaying
                        ? "heroicons:pause-16-solid"
                        : "heroicons:play-16-solid"
                  }
                  fontSize={24}
                />
              </button>

              <span
                dir="ltr"
                className="font-secondary text-sm tabular-nums text-primary/80 whitespace-nowrap"
              >
                {formatVideoTime(currentTime)} / {formatVideoTime(duration)}
              </span>

              <input
                type="range"
                dir="ltr"
                aria-label={t("video.seek")}
                min={0}
                max={duration || 0}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 min-w-0 accent-side-2 cursor-pointer"
              />

              <button
                type="button"
                aria-label={t(isMuted ? "video.unmute" : "video.mute")}
                onClick={toggleMute}
                className={controlButtonClass}
              >
                <Iconify
                  icon={
                    isMuted
                      ? "heroicons:speaker-x-mark-16-solid"
                      : "heroicons:speaker-wave-16-solid"
                  }
                  fontSize={24}
                />
              </button>

              <button
                type="button"
                aria-label={t("video.close")}
                onClick={onClose}
                className={`${controlButtonClass} hover:text-red-400`}
              >
                <Iconify icon="heroicons:x-mark-16-solid" fontSize={24} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
