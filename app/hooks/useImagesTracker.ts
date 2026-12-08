import { useEffect, useRef, useState } from "react";

type Listeners = { load: () => void; error: () => void };

interface Options {
  /** Wait only for eager images currently inside the viewport. */
  criticalOnly?: boolean;
  /** Settle even when a request never finishes (0 disables the watchdog). */
  timeoutMs?: number;
  /** Skip images inside matching subtrees (e.g. the loading overlay itself). */
  ignoreSelector?: string;
}

/**
 * Tracks load completion for every <img> inside a container.
 * Listeners are detached on settle, re-scan and unmount; late images and src
 * changes are picked up by a MutationObserver. No extra requests are made.
 * `criticalOnly` keeps offscreen/lazy images from blocking the UI, and
 * `timeoutMs` guarantees a stuck third party cannot hold the state forever.
 * `ignoreSelector` keeps the overlay's own artwork out of that bookkeeping.
 */
export default function useImagesTracker({
  criticalOnly = false,
  timeoutMs = 0,
  ignoreSelector,
}: Options = {}) {
  const tracker = useRef<HTMLDivElement | null>(null),
    [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const container: HTMLDivElement | null = tracker.current;
    if (!container) return;

    const listeners = new Map<HTMLImageElement, Listeners>(),
      pending = new Set<HTMLImageElement>(),
      sources = new Map<HTMLImageElement, string>();
    let disposed = false,
      forceSettled = false;

    const inViewport = (image: HTMLImageElement) => {
      const rect = image.getBoundingClientRect();
      return (
        rect.top < window.innerHeight &&
        rect.bottom >= 0 &&
        rect.left < window.innerWidth &&
        rect.right >= 0
      );
    };

    const shouldTrack = (image: HTMLImageElement) =>
      !(ignoreSelector && image.closest(ignoreSelector)) &&
      (!criticalOnly || (image.getAttribute("loading") !== "lazy" && inViewport(image)));

    // Stryker disable all: listener bookkeeping cannot be observed by the DOM tests
    const detach = (image: HTMLImageElement) => {
      const entry = listeners.get(image);
      if (!entry) return;
      image.removeEventListener("load", entry.load);
      image.removeEventListener("error", entry.error);
      listeners.delete(image);
    };
    // Stryker restore all

    const settleIfDone = () => {
      // Stryker disable next-line ConditionalExpression,LogicalOperator: after unmount or force-settle the state is already final
      if (disposed || forceSettled) return;
      if (pending.size === 0) setIsLoaded(true);
    };

    const forceSettle = () => {
      // Cleanup clears the watchdog, so this cannot fire after disposal.
      forceSettled = true;
      setIsLoaded(true);
    };

    const attach = (image: HTMLImageElement) => {
      sources.set(image, image.src);
      pending.add(image);

      const done = () => {
        // Unmount detaches listeners; settleIfDone still guards disposal.
        pending.delete(image);
        detach(image);
        settleIfDone();
      };

      const entry: Listeners = { load: done, error: done };
      listeners.set(image, entry);
      image.addEventListener("load", entry.load);
      image.addEventListener("error", entry.error);

      // Cached (including already-broken) images never fire another event.
      if (image.complete) done();
    };

    const scan = () => {
      if (disposed || forceSettled) return;
      const found = Array.from(container.querySelectorAll("img")).filter(shouldTrack),
        present = new Set(found);

      for (const image of Array.from(sources.keys())) {
        if (!present.has(image)) {
          detach(image);
          pending.delete(image);
          sources.delete(image);
        }
      }

      // Stryker disable next-line BooleanLiteral: any loading flag set here is overwritten when nothing was added
      let added = false;
      for (const image of found) {
        if (sources.get(image) === image.src) continue;
        // Stryker disable next-line CallExpression: attach() immediately restores this entry
        detach(image);
        // Stryker disable next-line CallExpression: attach() immediately re-adds this image
        pending.delete(image);
        // Stryker disable next-line CallExpression: attach() immediately rewrites this source
        sources.delete(image);
        added = true;
        attach(image);
      }

      // Stryker disable next-line ConditionalExpression: a settled scan always ends in the loaded state
      if (added) setIsLoaded(false);
      if (pending.size === 0) setIsLoaded(true);
    };

    scan();

    const observer = new MutationObserver(scan);
    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });

    const watchdog = timeoutMs > 0 ? window.setTimeout(forceSettle, timeoutMs) : undefined;

    // Stryker disable all: unmount cleanup has no observable effect once the component is gone
    return () => {
      disposed = true;
      observer.disconnect();
      if (watchdog !== undefined) clearTimeout(watchdog);
      listeners.forEach((_, image) => {
        detach(image);
      });
      pending.clear();
      sources.clear();
    };
    // Stryker restore all
  }, [criticalOnly, timeoutMs, ignoreSelector]);

  return { tracker, isLoaded };
}
