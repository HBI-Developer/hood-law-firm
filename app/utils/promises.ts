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
  ignorePromise(video.play(), "video.play");
}
