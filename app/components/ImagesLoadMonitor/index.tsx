import { useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useNavigation } from "react-router";
import useImagesTracker from "~/hooks/useImagesTracker";
import { isLoaded, isLoading } from "~/store/slices/loading";

interface Props {
  className?: string;
  children: React.ReactNode;
}

export default function ImagesLoadMonitor({ className, children }: Props) {
  const dispatch = useDispatch(),
    navigation = useNavigation(),
    location = useLocation(),
    pathname = location.pathname,
    lastPath = useRef(""),
    { tracker, isLoaded: areImagesLoaded } = useImagesTracker();

  // biome-ignore lint/correctness/useExhaustiveDependencies: remember the initial path only; later changes are handled by the navigation effect
  useEffect(() => {
    lastPath.current = pathname;
  }, []);

  useEffect(() => {
    if (navigation.state === "loading" || (pathname && pathname !== lastPath.current)) {
      dispatch(isLoading());
      lastPath.current = pathname;
    }
  }, [navigation.state, pathname, dispatch]);

  useEffect(() => {
    if (!areImagesLoaded) return;
    const timer = setTimeout(() => dispatch(isLoaded()), 500);

    return () => clearTimeout(timer);
  }, [areImagesLoaded, dispatch]);

  return (
    <div className={className} ref={tracker}>
      {children}
    </div>
  );
}
