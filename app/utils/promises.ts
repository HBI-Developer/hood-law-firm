/**
 * Mark a promise-returning call as intentionally unawaited.
 * Keeps fire-and-forget behaviour while making failures visible.
 */
export function ignorePromise(result: Promise<unknown>, context = "background task"): void {
  void result.then(undefined, (error: unknown) => {
    console.warn(`[${context}] rejected:`, error);
  });
}

/** Play a video without leaving an unhandled rejection when autoplay is blocked. */
export function safePlay(video: HTMLVideoElement | null): void {
  if (!video) return;
  void video.play().catch((error: unknown) => {
    // AbortError: playback was interrupted (pause, seek to end, or the element
    // was removed on close). NotSupportedError: this browser cannot decode the
    // source; callers fall back to an embed elsewhere. Neither is an app bug,
    // so neither is worth logging.
    if (
      error instanceof DOMException &&
      (error.name === "AbortError" || error.name === "NotSupportedError")
    )
      return;
    console.warn("[video.play] rejected:", error);
  });
}
