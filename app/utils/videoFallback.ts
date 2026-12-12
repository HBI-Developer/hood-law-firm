/**
 * Playback source stages for the intro video, in order:
 * primary direct stream, fallback direct stream, then embed iframe.
 */
export type VideoPlaybackStage = "primary" | "fallback" | "embed";

/** Codec-less browsers skip straight to the embed instead of failing twice. */
export function initialVideoStage(canPlayNative: boolean, hasEmbed: boolean): VideoPlaybackStage {
  return !canPlayNative && hasEmbed ? "embed" : "primary";
}

/** Next stage after a source failure, or `null` when nothing is left to try. */
export function nextVideoStage(
  stage: VideoPlaybackStage,
  hasFallback: boolean,
  hasEmbed: boolean,
): VideoPlaybackStage | null {
  if (stage === "primary") return hasFallback ? "fallback" : hasEmbed ? "embed" : null;
  if (stage === "fallback") return hasEmbed ? "embed" : null;
  return null;
}
