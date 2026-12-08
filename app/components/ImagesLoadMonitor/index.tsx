import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigation } from "react-router";
import { ANIMATION_DURATION } from "~/constants";
import useImagesTracker from "~/hooks/useImagesTracker";
import type { RootState } from "~/store";
import { clearPendingNavigation, isLoaded, isLoading } from "~/store/slices/loading";

interface Props {
  className?: string;
  children: React.ReactNode;
}

/** A stalled CDN must never hold the whole page hostage. */
const CRITICAL_IMAGE_TIMEOUT = 3000;

/** Absolute ceiling: no loading cycle may keep the overlay up longer than this. */
const MAX_LOADING_MS = 8000;

export default function ImagesLoadMonitor({ className, children }: Props) {
  const dispatch = useDispatch(),
    loading = useSelector((state: RootState) => state.loading.loading),
    pendingNavigation = useSelector((state: RootState) => state.loading.pendingNavigation),
    generation = useSelector((state: RootState) => state.loading.generation),
    navigation = useNavigation(),
    location = useLocation(),
    pathname = location.pathname,
    lastPath = useRef(pathname),
    navigationWasLoading = useRef(false),
    loadingStartedAt = useRef(Date.now()),
    { tracker, isLoaded: areCriticalImagesLoaded } = useImagesTracker({
      criticalOnly: true,
      timeoutMs: CRITICAL_IMAGE_TIMEOUT,
      ignoreSelector: "[data-loading-overlay]",
    });

  // Every isLoading() opens a fresh cycle, even when the flag was already true
  // (e.g. a link clicked while the initial overlay is still on screen).
  // biome-ignore lint/correctness/useExhaustiveDependencies: generation is a trigger only; its value is not read in the body
  useEffect(() => {
    loadingStartedAt.current = Date.now();
  }, [generation]);

  useEffect(() => {
    if (navigation.state === "loading") {
      navigationWasLoading.current = true;
      // isLoading() also clears a click-pending navigation (see loading slice).
      dispatch(isLoading());
      lastPath.current = pathname;
      return;
    }

    if (pathname && pathname !== lastPath.current) {
      dispatch(isLoading());
      lastPath.current = pathname;
      navigationWasLoading.current = false;
      return;
    }

    // Navigation finished without a pathname change (e.g. it failed or was
    // superseded): release any click-pending flag it never confirmed, so the
    // hide timer below is not gated forever (the 8s hard cap is the backstop).
    if (navigationWasLoading.current) {
      navigationWasLoading.current = false;
      if (pendingNavigation) dispatch(clearPendingNavigation());
    }
  }, [navigation.state, pathname, pendingNavigation, dispatch]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: generation and pathname re-arm the hide timer without being read in the body
  useEffect(() => {
    // pendingNavigation: a click is still inside NavLink's fade-in delay and
    // navigate() has not been called yet. Hiding here would reveal the
    // current page for a frame before the router's own isLoading() brings
    // the overlay back — the reported flicker.
    if (!loading || pendingNavigation || navigation.state === "loading" || !areCriticalImagesLoaded)
      return;

    // Any change to the gating values above re-runs this effect and the
    // cleanup below clears the pending timer, so firing implies the gate
    // still holds.
    const remaining = Math.max(0, ANIMATION_DURATION - (Date.now() - loadingStartedAt.current)),
      timer = setTimeout(() => dispatch(isLoaded()), remaining);

    return () => clearTimeout(timer);
  }, [
    loading,
    pendingNavigation,
    generation,
    navigation.state,
    pathname,
    areCriticalImagesLoaded,
    dispatch,
  ]);

  // Hard cap independent of image/navigation bookkeeping: if a cycle re-arms
  // itself (repeated isLoading dispatches, a tracker re-scan loop), the
  // overlay still lifts. The budget starts when loading flips true and is
  // not reset by further isLoading() dispatches while it stays true; it
  // resets only after loading has fully cleared (effect cleanup + rerun).
  useEffect(() => {
    if (!loading) return;

    const startedAt = Date.now(),
      id = setInterval(() => {
        if (Date.now() - startedAt > MAX_LOADING_MS) dispatch(isLoaded());
      }, 500);

    return () => clearInterval(id);
  }, [loading, dispatch]);

  return (
    <div className={className} ref={tracker}>
      {children}
    </div>
  );
}
