import { useEffect, useRef } from "react";
import { useDispatch, useStore } from "react-redux";
import { useMatch, useNavigate, useResolvedPath } from "react-router";
import { ANIMATION_DURATION } from "~/constants";
import type { RootState } from "~/store";
import { markPendingNavigation } from "~/store/slices/loading";

interface Props {
  to: string;
  children: React.ReactNode;
  className?: string | ((props: { isActive: boolean }) => string);
  end?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}

export default function NavLink({ to, children, className, end, onClick }: Props) {
  const navigate = useNavigate(),
    resolved = useResolvedPath(to),
    match = useMatch({ path: resolved.pathname, end: end ?? false }),
    isActive = Boolean(match),
    dispatch = useDispatch(),
    store = useStore<RootState>(),
    navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null),
    computedClassName = typeof className === "function" ? className({ isActive }) : className,
    handleNavigation = (e: React.MouseEvent) => {
      // Let the browser handle new-tab / new-window intents.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      if (navigationTimer.current !== null) {
        clearTimeout(navigationTimer.current);
        navigationTimer.current = null;
      }
      if (isActive) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      dispatch(markPendingNavigation());
      const generation = store.getState().loading.generation;

      navigationTimer.current = setTimeout(() => {
        navigationTimer.current = null;
        // Another link or a language switch may have superseded this click.
        if (store.getState().loading.generation !== generation) return;
        onClick?.(e);
        void navigate(to);
      }, ANIMATION_DURATION);
    };

  useEffect(
    () => () => {
      if (navigationTimer.current !== null) clearTimeout(navigationTimer.current);
    },
    [],
  );

  return (
    <a href={to} onClick={handleNavigation} className={computedClassName}>
      {children}
    </a>
  );
}
