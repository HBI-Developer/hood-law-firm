import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigation } from "react-router";
import { ANIMATION_DURATION } from "~/constants";
import useImagesTracker from "~/hooks/useImagesTracker";
import type { RootState } from "~/store";
import { isLoaded, isLoading } from "~/store/slices/loading";

interface Props {
  className?: string;
  children: React.ReactNode;
}

/** A stalled CDN must never hold the whole page hostage. */
const CRITICAL_IMAGE_TIMEOUT = 3000;

export default function ImagesLoadMonitor({ className, children }: Props) {
  const dispatch = useDispatch(),
    loading = useSelector((state: RootState) => state.loading.loading),
    generation = useSelector((state: RootState) => state.loading.generation),
    navigation = useNavigation(),
    location = useLocation(),
    pathname = location.pathname,
    lastPath = useRef(""),
    loadingStartedAt = useRef(Date.now()),
    { tracker, isLoaded: areCriticalImagesLoaded } = useImagesTracker({
      criticalOnly: true,
      timeoutMs: CRITICAL_IMAGE_TIMEOUT,
      ignoreSelector: "[data-loading-overlay]",
    }),
    // Read the freshest state inside a pending hide timer; deps cleanup alone
    // cannot cover a state change that lands between renders.
    current = useRef({ navigationState: navigation.state, imagesLoaded: areCriticalImagesLoaded });

  current.current = { navigationState: navigation.state, imagesLoaded: areCriticalImagesLoaded };

  // biome-ignore lint/correctness/useExhaustiveDependencies: remember the initial path only; later changes are handled by the navigation effect
  useEffect(() => {
    lastPath.current = pathname;
  }, []);

  // Every isLoading() opens a fresh cycle, even when the flag was already true
  // (e.g. a link clicked while the initial overlay is still on screen).
  // biome-ignore lint/correctness/useExhaustiveDependencies: generation is a trigger only; its value is not read in the body
  useEffect(() => {
    loadingStartedAt.current = Date.now();
  }, [generation]);

  useEffect(() => {
    if (navigation.state === "loading" || (pathname && pathname !== lastPath.current)) {
      dispatch(isLoading());
      lastPath.current = pathname;
    }
  }, [navigation.state, pathname, dispatch]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: generation and pathname re-arm the hide timer without being read in the body
  useEffect(() => {
    if (!loading || navigation.state === "loading" || !areCriticalImagesLoaded) return;

    const remaining = Math.max(0, ANIMATION_DURATION - (Date.now() - loadingStartedAt.current)),
      timer = setTimeout(() => {
        const latest = current.current;
        if (latest.navigationState === "idle" && latest.imagesLoaded) dispatch(isLoaded());
      }, remaining);

    return () => clearTimeout(timer);
  }, [loading, generation, navigation.state, pathname, areCriticalImagesLoaded, dispatch]);

  return (
    <div className={className} ref={tracker}>
      {children}
    </div>
  );
}
