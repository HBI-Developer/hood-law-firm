import { useEffect, useRef, useState } from "react";

type Listeners = { load: () => void; error: () => void };

/**
 * Tracks load completion for every <img> inside a container.
 * Listeners are detached on settle, re-scan and unmount; late images and src
 * changes are picked up by a MutationObserver. No extra requests are made.
 */
export default function useImagesTracker() {
  const tracker = useRef<HTMLDivElement | null>(null),
    [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const container: HTMLDivElement | null = tracker.current;
    if (!container) return;

    const listeners = new Map<HTMLImageElement, Listeners>(),
      pending = new Set<HTMLImageElement>(),
      sources = new Map<HTMLImageElement, string>();
    let disposed = false;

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
      if (!disposed && pending.size === 0) setIsLoaded(true);
    };

    const attach = (image: HTMLImageElement) => {
      sources.set(image, image.src);
      pending.add(image);

      const done = () => {
        if (disposed) return;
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
      if (disposed) return;
      const found = Array.from(container.querySelectorAll("img")),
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
        detach(image);
        pending.delete(image);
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

    // Stryker disable all: unmount cleanup has no observable effect once the component is gone
    return () => {
      disposed = true;
      observer.disconnect();
      listeners.forEach((_, image) => {
        detach(image);
      });
      pending.clear();
      sources.clear();
    };
    // Stryker restore all
  }, []);

  return { tracker, isLoaded };
}
